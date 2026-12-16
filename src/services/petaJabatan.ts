/**
 * Service layer & resolver untuk modul Peta Jabatan (/peta-jabatan).
 *
 * Mengikuti konfigurasi VITE_DATA_SOURCE ('mock' | 'remote'):
 * - 'mock'   -> memakai mockPetaJabatanDataset (data contoh non-PII).
 * - 'remote' -> fetch ke /api/peta-jabatan dengan JWT Supabase (khusus superadmin & admin).
 */

import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { mockPetaJabatanDataset } from '@/mock/petaJabatan'
import type {
  BezettingSourceMode,
  DukPetaPegawaiItem,
  EvaluasiFormasiItem,
  FormasiStatus,
  MonitoringAnjabItem,
  PemangkuPersonLink,
  PemangkuSnapshotItem,
  PetaJabatanDataset,
  PetaJabatanSummary,
  Proyeksi5TahunItem,
  ResolvedJabatanRow,
  ResolvedPetaJabatanView,
  UnmatchedDukEmployee,
  UsulanFormasiItem,
} from '@/types/petaJabatan'

const DATA_SOURCE: 'mock' | 'remote' =
  import.meta.env.VITE_DATA_SOURCE === 'remote' ? 'remote' : 'mock'

const SIMULATED_DELAY_MS = 250

let pendingRequest: Promise<PetaJabatanDataset> | null = null

export function invalidatePetaJabatanCache(): void {
  pendingRequest = null
}

async function getAuthHeaders(): Promise<HeadersInit> {
  if (!isSupabaseConfigured) return {}
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.access_token) {
    throw new Error('Sesi login tidak ditemukan. Silakan login kembali.')
  }
  return {
    Authorization: `Bearer ${session.access_token}`,
  }
}

export async function getPetaJabatanData(options?: {
  forceRefresh?: boolean
}): Promise<PetaJabatanDataset> {
  const isForce = Boolean(options?.forceRefresh)
  if (isForce) {
    invalidatePetaJabatanCache()
  }

  if (DATA_SOURCE !== 'remote') {
    return new Promise((resolve) =>
      setTimeout(() => resolve(mockPetaJabatanDataset), SIMULATED_DELAY_MS),
    )
  }

  if (pendingRequest !== null) return pendingRequest

  pendingRequest = (async () => {
    const headers = await getAuthHeaders()
    const endpoint = isForce ? '/api/peta-jabatan?refresh=1' : '/api/peta-jabatan'
    const response = await fetch(endpoint, { headers })

    if (!response.ok) {
      let detail = ''
      try {
        const errBody = (await response.json()) as { error?: unknown }
        if (errBody && typeof errBody.error === 'string') detail = errBody.error
      } catch {
        // abaikan jika non-JSON
      }
      throw new Error(detail || `Gagal memuat data Peta Jabatan (HTTP ${response.status}).`)
    }

    const payload = (await response.json()) as unknown
    if (
      !payload ||
      typeof payload !== 'object' ||
      !('jabatanFormasi' in payload) ||
      !Array.isArray((payload as PetaJabatanDataset).jabatanFormasi)
    ) {
      throw new Error('Format data Peta Jabatan tidak valid.')
    }

    return payload as PetaJabatanDataset
  })().catch((err: unknown) => {
    pendingRequest = null
    throw err
  })

  return pendingRequest
}

export function normalizeTextKey(value: string | undefined | null): string {
  return (value ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
}

export function normalizeBidangKey(value: string | undefined | null): string {
  const upper = (value ?? '').trim().toUpperCase().replace(/\s+/g, ' ')
  if (!upper) return ''
  if (upper.includes('PIMPINAN')) return 'PIMPINAN'
  if (upper.includes('UMUM')) return 'UMUM'
  if (upper.includes('PENDIDIKAN')) return 'PENDIDIKAN'
  if (upper.includes('PELATIHAN')) return 'PELATIHAN'
  return upper
}

export function formatUnitLabel(value: string | undefined | null): string {
  const raw = (value ?? '').trim()
  if (!raw) return '-'
  const kode = normalizeBidangKey(raw)
  if (kode === 'PIMPINAN') return 'Pimpinan'
  if (kode === 'UMUM') return 'Bagian Umum'
  if (kode === 'PENDIDIKAN') return 'Bidang Pendidikan'
  if (kode === 'PELATIHAN') return 'Bidang Pelatihan'
  return raw
}

export function compositeJabatanKey(bidang: string, jabatan: string): string {
  return `${normalizeBidangKey(bidang)}::${normalizeTextKey(jabatan)}`
}

export function formatShortJenisJabatan(jenisJabatan: string): string {
  const lower = jenisJabatan.toLowerCase()
  if (lower.includes('pratama') || lower.includes('madya (es')) return 'JPT (Es. II)'
  if (lower.includes('administrator')) return 'Administrator (Es. III)'
  if (lower.includes('pengawas')) return 'Pengawas (Es. IV)'
  if (lower.includes('jft') || lower.includes('fungsional')) return 'JFT'
  if (lower.includes('jfu') || lower.includes('pelaksana')) return 'JFU / Pelaksana'
  return jenisJabatan || '-'
}

function isPnsStatus(status: string): boolean {
  const u = status.trim().toUpperCase()
  return u === 'PNS' || u === 'CPNS'
}

function isPppkStatus(status: string): boolean {
  const u = status.trim().toUpperCase()
  return u.includes('PPPK') || u === 'P3K'
}

function deriveFormasiStatus(
  kebutuhanTotal: number,
  bezettingTotal: number,
  selisihTotal: number,
): FormasiStatus {
  if (kebutuhanTotal === 0) return 'kebutuhan_kosong'
  if (bezettingTotal === 0) return 'lowong_total'
  if (selisihTotal < 0) return 'kurang'
  if (selisihTotal === 0) return 'terpenuhi'
  return 'surplus'
}

function toPersonLinks(
  names: string[],
  statusLabel: string,
  linkMap: Record<string, PemangkuPersonLink>,
): PemangkuPersonLink[] {
  return names.map((rawName) => {
    const match = linkMap[normalizeTextKey(rawName)]
    if (match) {
      return {
        nama: match.nama,
        nip: match.nip,
        status: match.status || statusLabel,
        golongan: match.golongan,
      }
    }
    return {
      nama: rawName,
      nip: null,
      status: statusLabel,
    }
  })
}

/**
 * Menggabungkan data formasi tahunan (Input Jabatan), data DUK bulanan,
 * snapshot Pemangku, Monitoring Anjab, Proyeksi 5 Tahun, dan Usulan Formasi
 * menjadi view-model siap tampil untuk (tahun, bulan) yang dipilih.
 */
export function resolvePetaJabatanView(
  dataset: PetaJabatanDataset,
  tahun: number,
  bulan: number,
  sourceMode: BezettingSourceMode,
): ResolvedPetaJabatanView {
  const yearKey = String(tahun)

  // 1. Peta nama -> profil DUK agar nama dari Pemangku & Tusi bisa di-link ke /pegawai/:nip
  const employeeLinkMap: Record<string, PemangkuPersonLink> = {}
  for (const emp of dataset.dukPegawai) {
    const nameKey = normalizeTextKey(emp.nama)
    if (!nameKey) continue
    employeeLinkMap[nameKey] = {
      nama: emp.nama,
      nip: emp.nip || null,
      status: emp.status,
      golongan: emp.golongan,
    }
  }

  // 1b. Peta nama -> daftar Tim Kerja (Tusi) yang diikuti pegawai (untuk mendeteksi peran ganda/rangkap tim)
  const employeeTusiSetMap = new Map<string, Set<string>>()
  for (const tim of dataset.tusiTim) {
    for (const butir of tim.butirTusi) {
      for (const rawNama of butir.anggota) {
        const nameKey = normalizeTextKey(rawNama)
        if (!nameKey) continue
        let set = employeeTusiSetMap.get(nameKey)
        if (!set) {
          set = new Set<string>()
          employeeTusiSetMap.set(nameKey, set)
        }
        set.add(tim.namaTim)
      }
    }
  }
  const employeeTusiMap: Record<string, string[]> = {}
  for (const [k, set] of employeeTusiSetMap.entries()) {
    employeeTusiMap[k] = Array.from(set)
  }

  // 2. Index lookup untuk Pemangku snapshot, Anjab, Proyeksi 5 Tahun, Usulan, Evaluasi
  const snapshotMap = new Map<string, PemangkuSnapshotItem>()
  let hasAnySnapshotBezetting = false
  for (const s of dataset.pemangkuSnapshot) {
    snapshotMap.set(compositeJabatanKey(s.bidang, s.jabatan), s)
    if (
      s.bezettingPns > 0 ||
      s.bezettingPppk > 0 ||
      s.asnEksisting > 0 ||
      s.pemangkuPns.length > 0 ||
      s.pemangkuPppk.length > 0
    ) {
      hasAnySnapshotBezetting = true
    }
  }

  const anjabMap = new Map<string, MonitoringAnjabItem>()
  for (const a of dataset.monitoringAnjab) {
    anjabMap.set(compositeJabatanKey(a.bidang, a.jabatan), a)
  }

  const proyeksiMap = new Map<string, Proyeksi5TahunItem>()
  for (const p of dataset.proyeksi5Tahun) {
    proyeksiMap.set(compositeJabatanKey(p.bidang, p.jabatan), p)
  }

  const usulanMap = new Map<string, UsulanFormasiItem[]>()
  for (const u of dataset.usulanFormasi) {
    const k = compositeJabatanKey(u.unitKerja, u.jabatan)
    const arr = usulanMap.get(k) ?? []
    arr.push(u)
    usulanMap.set(k, arr)
  }

  const evaluasiMap = new Map<string, EvaluasiFormasiItem[]>()
  for (const ev of dataset.evaluasiFormasi) {
    const k = compositeJabatanKey(ev.bidang || ev.unitKerja, ev.jabatan)
    const arr = evaluasiMap.get(k) ?? []
    arr.push(ev)
    evaluasiMap.set(k, arr)
  }

  // 3. Filter pegawai DUK aktif untuk (tahun, bulan) yang dipilih
  const dukActiveForPeriod: DukPetaPegawaiItem[] = []
  for (const emp of dataset.dukPegawai) {
    const months = emp.aktifPerTahun[yearKey] ?? []
    if (months.includes(bulan)) {
      dukActiveForPeriod.push(emp)
    }
  }
  const isDukEmptyForSelectedPeriod = dukActiveForPeriod.length === 0
  // Fallback ke DUK live bila sheet Pemangku kosong (mis. formula IMPORTRANGE tertahan)
  const effectiveSource: BezettingSourceMode =
    sourceMode === 'snapshot' && !hasAnySnapshotBezetting && !isDukEmptyForSelectedPeriod
      ? 'duk'
      : sourceMode

  // 4. Filter jabatan aktif pada tahun terpilih (`exist === true`)
  const activePositions = dataset.jabatanFormasi.filter(
    (item) => item.perTahun[yearKey]?.exist === true,
  )

  const hasNonPimpinan = activePositions.some((item) => item.unitGroup !== 'PIMPINAN')
  const isOnlyPimpinanExistForYear = activePositions.length > 0 && !hasNonPimpinan

  // 5. Kelompokkan pegawai DUK aktif ke jabatan aktif menggunakan composite key (bidang, jabatan)
  //    dengan fallback match jabatan khusus untuk baris PIMPINAN jika bidang di DUK berbeda/kosong.
  const dukGroupedByComposite = new Map<string, DukPetaPegawaiItem[]>()
  const pimpinanPositionByJabatan = new Map<string, string>()
  const activeCompositeSet = new Set<string>()

  for (const pos of activePositions) {
    const cKey = compositeJabatanKey(pos.bidang, pos.jabatan)
    activeCompositeSet.add(cKey)
    if (pos.unitGroup === 'PIMPINAN') {
      pimpinanPositionByJabatan.set(normalizeTextKey(pos.jabatan), cKey)
    }
  }

  const unmatchedDukEmployees: UnmatchedDukEmployee[] = []
  for (const emp of dukActiveForPeriod) {
    const empJabatanKey = normalizeTextKey(emp.jabatan)
    const empComposite = compositeJabatanKey(emp.bidangBagian, emp.jabatan)

    let targetKey: string | null = null
    if (activeCompositeSet.has(empComposite)) {
      targetKey = empComposite
    } else if (pimpinanPositionByJabatan.has(empJabatanKey)) {
      targetKey = pimpinanPositionByJabatan.get(empJabatanKey) ?? null
    }

    if (targetKey) {
      const list = dukGroupedByComposite.get(targetKey) ?? []
      list.push(emp)
      dukGroupedByComposite.set(targetKey, list)
    } else {
      unmatchedDukEmployees.push({
        nama: emp.nama,
        nip: emp.nip,
        jabatan: emp.jabatan || '-',
        bidangBagian: emp.bidangBagian || '-',
        status: emp.status || '-',
        golongan: emp.golongan || '-',
      })
    }
  }

  // 6. Susun baris final & kumpulkan nama pemangku terpetakan
  const rows: ResolvedJabatanRow[] = []
  const mappedNameKeys = new Set<string>()
  let totalKebutuhanAbk = 0
  let totalKebutuhanPns = 0
  let totalKebutuhanPppk = 0
  let totalBezetting = 0
  let totalBezettingPns = 0
  let totalBezettingPppk = 0
  let totalLowongTotal = 0
  let totalKurang = 0
  let totalTerpenuhi = 0
  let totalSurplus = 0
  let totalKebutuhanKosong = 0

  for (const item of activePositions) {
    const yearVal = item.perTahun[yearKey]
    const kebutuhanPns = yearVal?.kebutuhanPns ?? 0
    const kebutuhanPppk = yearVal?.kebutuhanPppk ?? 0
    const kebutuhanTotal = kebutuhanPns + kebutuhanPppk

    const cKey = compositeJabatanKey(item.bidang, item.jabatan)
    const snapshot = snapshotMap.get(cKey)
    const dukMembers = dukGroupedByComposite.get(cKey) ?? []

    let pemangkuPnsList: PemangkuPersonLink[] = []
    let pemangkuPppkList: PemangkuPersonLink[] = []
    let bezettingPns = 0
    let bezettingPppk = 0

    if (effectiveSource === 'duk') {
      const pnsMembers = dukMembers.filter((m) => isPnsStatus(m.status))
      const pppkMembers = dukMembers.filter((m) => isPppkStatus(m.status))
      // Jika ada pegawai aktif non-PNS/non-PPPK (mis. status kosong) tetap hitung terpisah bila perlu
      bezettingPns = pnsMembers.length
      bezettingPppk = pppkMembers.length
      pemangkuPnsList = pnsMembers.map((m) => ({
        nama: m.nama,
        nip: m.nip || null,
        status: m.status,
        golongan: m.golongan,
      }))
      pemangkuPppkList = pppkMembers.map((m) => ({
        nama: m.nama,
        nip: m.nip || null,
        status: m.status,
        golongan: m.golongan,
      }))
    } else if (snapshot) {
      bezettingPns = snapshot.bezettingPns
      bezettingPppk = snapshot.bezettingPppk
      pemangkuPnsList = toPersonLinks(snapshot.pemangkuPns, 'PNS', employeeLinkMap)
      pemangkuPppkList = toPersonLinks(snapshot.pemangkuPppk, 'PPPK', employeeLinkMap)
    }

    const bezettingTotal = bezettingPns + bezettingPppk
    const selisihPns = bezettingPns - kebutuhanPns
    const selisihPppk = bezettingPppk - kebutuhanPppk
    const selisihTotal = bezettingTotal - kebutuhanTotal
    const persentaseTerisi =
      kebutuhanTotal > 0 ? Math.round((bezettingTotal / kebutuhanTotal) * 100) : null
    const statusFormasi = deriveFormasiStatus(kebutuhanTotal, bezettingTotal, selisihTotal)

    totalKebutuhanPns += kebutuhanPns
    totalKebutuhanPppk += kebutuhanPppk
    totalKebutuhanAbk += kebutuhanTotal
    totalBezettingPns += bezettingPns
    totalBezettingPppk += bezettingPppk
    totalBezetting += bezettingTotal

    if (statusFormasi === 'lowong_total') totalLowongTotal++
    else if (statusFormasi === 'kurang') totalKurang++
    else if (statusFormasi === 'terpenuhi') totalTerpenuhi++
    else if (statusFormasi === 'surplus') totalSurplus++
    else if (statusFormasi === 'kebutuhan_kosong') totalKebutuhanKosong++

    for (const p of pemangkuPnsList) {
      mappedNameKeys.add(normalizeTextKey(p.nama))
    }
    for (const p of pemangkuPppkList) {
      mappedNameKeys.add(normalizeTextKey(p.nama))
    }

    rows.push({
      id: item.id,
      unitGroup: item.unitGroup,
      bidang: item.bidang,
      unitKerja: item.unitKerja,
      jabatan: item.jabatan,
      jenisJabatan: item.jenisJabatan,
      kelasJabatan: item.kelasJabatan,
      kebutuhanPns,
      kebutuhanPppk,
      kebutuhanTotal,
      bezettingPns,
      bezettingPppk,
      bezettingTotal,
      selisihPns,
      selisihPppk,
      selisihTotal,
      persentaseTerisi,
      statusFormasi,
      pemangkuPnsList,
      pemangkuPppkList,
      proyeksiPengajuan: snapshot
        ? toPersonLinks(snapshot.proyeksiPengajuan, 'Proyeksi', employeeLinkMap)
        : [],
      proyeksiHasilAkhir: snapshot
        ? toPersonLinks(snapshot.proyeksiHasilAkhir, 'Hasil Akhir', employeeLinkMap)
        : [],
      anjabInfo: anjabMap.get(cKey),
      proyeksi5Tahun: proyeksiMap.get(cKey),
      usulanTerkait: usulanMap.get(cKey) ?? [],
      evaluasiTerkait: evaluasiMap.get(cKey) ?? [],
    })
  }

  const summary: PetaJabatanSummary = {
    totalJabatanAktif: rows.length,
    totalKebutuhanAbk,
    totalKebutuhanPns,
    totalKebutuhanPppk,
    totalBezetting,
    totalBezettingPns,
    totalBezettingPppk,
    totalGap: totalBezetting - totalKebutuhanAbk,
    totalLowongTotal,
    totalKurang,
    totalTerpenuhi,
    totalSurplus,
    totalKebutuhanKosong,
    persentaseTerisi:
      totalKebutuhanAbk > 0 ? Math.round((totalBezetting / totalKebutuhanAbk) * 100) : 0,
    dukActiveCountForPeriod: dukActiveForPeriod.length,
  }

  const snapshotEmployees =
    dukActiveForPeriod.length > 0 ? dukActiveForPeriod : dataset.dukPegawai

  const effectiveUnmatched =
    effectiveSource === 'snapshot'
      ? snapshotEmployees
          .filter((emp) => !mappedNameKeys.has(normalizeTextKey(emp.nama)))
          .map((emp) => ({
            nama: emp.nama,
            nip: emp.nip,
            jabatan: emp.jabatan || '-',
            bidangBagian: formatUnitLabel(emp.bidangBagian),
            status: emp.status || '-',
            golongan: emp.golongan || '-',
          }))
      : unmatchedDukEmployees

  return {
    rows,
    summary,
    activeSourceUsed: effectiveSource,
    isDukEmptyForSelectedPeriod,
    isOnlyPimpinanExistForYear,
    unmatchedDukEmployees: effectiveUnmatched,
    employeeLinkMap,
    employeeTusiMap,
  }
}
