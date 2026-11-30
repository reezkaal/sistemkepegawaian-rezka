import type { Employee, JenisKelamin, StatusKepegawaian } from '@/types/employee'
import type { LeaveMonthUsage, LeaveRecord, LeaveTypeUsage, LeaveYearValue } from '@/types/leave'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

/**
 * Data source REMOTE — lihat kontrak JSON lengkap di
 * docs/spreadsheet-integration.md.
 *
 * File ini TIDAK dipakai kecuali `VITE_DATA_SOURCE=remote` (lihat
 * services/api.ts). Selama env var itu tidak diisi, aplikasi tetap
 * memakai mock data seperti sebelumnya — tidak ada perubahan perilaku.
 *
 * ARSITEKTUR (setelah migrasi proxy):
 * Frontend memanggil endpoint Vercel Serverless (/api/employees,
 * /api/leave). Vercel Function membaca GOOGLE_APPS_SCRIPT_URL dari
 * environment variable SERVER-SIDE dan meneruskan request ke GAS.
 * URL GAS tidak pernah ada di JavaScript bundle yang dikirim ke browser.
 *
 * OPTIMASI PERFORMA:
 * In-memory promise deduplication: jika ada fetch sedang berjalan,
 * request berikutnya akan menunggu promise yang sama (bukan buat request
 * baru). Cache ini hilang saat tab di-refresh sehingga data selalu fresh.
 */

interface RemoteEmployeeRow {
  nama: string
  nip: string
  golongan?: string
  tmtGolongan?: string
  pendidikanPengangkatan?: string
  tmtPengangkatan?: string
  tmtJabatan?: string
  jabatan?: string
  kelasJabatan?: string
  eselon?: string
  status: string
  satker: string
  bidangBagian?: string
  subBagian?: string
  nomorAbsensi?: string
  jenisKelamin?: string
  tempatLahir?: string
  tanggalLahir?: string
  agama?: string
  gelarDepan?: string
  gelarBelakang?: string
  tingkatPendidikan?: string
  tahunLulus?: string
  institusiPendidikan?: string
  jurusan?: string
  alamat?: string
  emailPribadi?: string
  emailDinas?: string
  idBkn?: string
  kerpeg?: string
  nik?: string
  noHp?: string
  namaRekening?: string
  noRekening?: string
  bank?: string
  npwp?: string
  statusAktif?: boolean
  aktifBulanCount?: number
  aktifMulai?: string
  aktifSampai?: string
  aktifPeriode?: string
}

interface RemoteLeaveYearRow {
  nip: string
  nama: string
  unitKerja?: string
  tahun: number
  nMinus2?: number
  nMinus1?: number
  n?: number
  jenisCutiDipakai?: LeaveTypeUsage[]
  bulanCutiDipakai?: LeaveMonthUsage[]
}

/**
 * In-memory promise cache per session tab — hilang saat refresh.
 * Mencegah multiple HTTP request paralel untuk data yang sama.
 */
let pendingEmployeesRequest: Promise<RemoteEmployeeRow[]> | null = null
let pendingUptRequest: Promise<RemoteEmployeeRow[]> | null = null
let pendingLeaveRequest: Promise<RemoteLeaveYearRow[]> | null = null

export function invalidateRemoteEmployeesCache(): void {
  pendingEmployeesRequest = null
}

export function invalidateRemoteUptCache(): void {
  pendingUptRequest = null
}

export function invalidateRemoteLeaveCache(): void {
  pendingLeaveRequest = null
}

async function getAuthHeaders(): Promise<HeadersInit> {
  if (!isSupabaseConfigured) return {}
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.access_token) {
    throw new Error('Sesi login tidak ditemukan. Silakan login kembali.')
  }
  return {
    Authorization: `Bearer ${session.access_token}`,
  }
}

async function parseArrayResponse<T>(response: Response, errorLabel: string): Promise<T[]> {
  if (!response.ok) {
    throw new Error(`Gagal mengambil ${errorLabel} (HTTP ${response.status}).`)
  }
  const data = (await response.json()) as unknown
  if (!Array.isArray(data)) {
    const errMsg =
      data && typeof data === 'object' && 'error' in data
        ? String((data as { message?: unknown; error?: unknown }).message ?? (data as { error?: unknown }).error ?? '')
        : ''
    throw new Error(errMsg || `Format ${errorLabel} tidak valid.`)
  }
  return data as T[]
}

function fetchEmployeeEndpoint(
  endpoint: '/api/employees' | '/api/upt',
  errorLabel: string,
): Promise<RemoteEmployeeRow[]> {
  return getAuthHeaders()
    .then((headers) => fetch(endpoint, { headers }))
    .then((response) => parseArrayResponse<RemoteEmployeeRow>(response, errorLabel))
}

function fetchEmployees(): Promise<RemoteEmployeeRow[]> {
  if (pendingEmployeesRequest !== null) return pendingEmployeesRequest

  pendingEmployeesRequest = fetchEmployeeEndpoint('/api/employees', 'data pegawai').catch(
    (err: unknown) => {
      pendingEmployeesRequest = null
      throw err
    },
  )

  return pendingEmployeesRequest
}

function fetchUpt(): Promise<RemoteEmployeeRow[]> {
  if (pendingUptRequest !== null) return pendingUptRequest

  pendingUptRequest = fetchEmployeeEndpoint('/api/upt', 'data pegawai UPT').catch(
    (err: unknown) => {
      pendingUptRequest = null
      throw err
    },
  )

  return pendingUptRequest
}

/**
 * Fetch /api/leave — Vercel serverless proxy ke GAS.
 */
function fetchLeave(): Promise<RemoteLeaveYearRow[]> {
  if (pendingLeaveRequest !== null) return pendingLeaveRequest

  pendingLeaveRequest = getAuthHeaders()
    .then((headers) => fetch('/api/leave', { headers }))
    .then((response) => parseArrayResponse<RemoteLeaveYearRow>(response, 'data cuti'))
    .catch((err: unknown) => {
      pendingLeaveRequest = null
      throw err
    })

  return pendingLeaveRequest
}

function toJenisKelamin(value: string | undefined): JenisKelamin | undefined {
  if (value === 'L' || value === 'P') return value
  return undefined
}

function mapRowToEmployee(row: RemoteEmployeeRow): Employee {
  return {
    nip: row.nip,
    nama: row.nama,
    golongan: row.golongan,
    tmtGolongan: row.tmtGolongan,
    pendidikanPengangkatan: row.pendidikanPengangkatan,
    tmtPengangkatan: row.tmtPengangkatan,
    tmtJabatan: row.tmtJabatan,
    jabatan: row.jabatan,
    kelasJabatan: row.kelasJabatan,
    eselon: row.eselon,
    statusKepegawaian: row.status as StatusKepegawaian,
    satuanKerja: row.satker,
    bidangBagian: row.bidangBagian,
    subBagian: row.subBagian,
    nomorAbsensi: row.nomorAbsensi,
    jenisKelamin: toJenisKelamin(row.jenisKelamin),
    tempatLahir: row.tempatLahir,
    tanggalLahir: row.tanggalLahir,
    agama: row.agama,
    gelarDepan: row.gelarDepan,
    gelarBelakang: row.gelarBelakang,
    tingkatPendidikan: row.tingkatPendidikan,
    tahunLulus: row.tahunLulus,
    institusiPendidikan: row.institusiPendidikan,
    jurusan: row.jurusan,
    alamat: row.alamat,
    emailPribadi: row.emailPribadi,
    emailDinas: row.emailDinas,
    idBkn: row.idBkn,
    kerpeg: row.kerpeg,
    nik: row.nik,
    noHp: row.noHp,
    namaRekening: row.namaRekening,
    noRekening: row.noRekening,
    bank: row.bank,
    npwp: row.npwp,
    statusAktif: row.statusAktif ?? true,
    aktifBulanCount: row.aktifBulanCount,
    aktifMulai: row.aktifMulai,
    aktifSampai: row.aktifSampai,
    aktifPeriode: row.aktifPeriode,
  }
}

export async function getRemoteEmployees(): Promise<Employee[]> {
  const employees = await fetchEmployees()
  return employees.map(mapRowToEmployee)
}

export async function getRemoteUptEmployees(): Promise<Employee[]> {
  const employees = await fetchUpt()
  return employees.map(mapRowToEmployee)
}

/**
 * Mengelompokkan baris panjang (long format, satu baris per pegawai per
 * tahun) dari Apps Script menjadi LeaveRecord[] (satu record per
 * pegawai dengan array nilaiTahunan) - bentuk yang sama persis dengan
 * yang sudah dipakai mock data, supaya tidak ada perubahan di
 * hook/komponen manapun.
 */
export async function getRemoteLeaveRecords(): Promise<LeaveRecord[]> {
  const rows = await fetchLeave()

  const byKey = new Map<string, LeaveRecord>()
  for (const row of rows) {
    const yearValue: LeaveYearValue = {
      tahun: row.tahun,
      nMinus2: row.nMinus2,
      nMinus1: row.nMinus1,
      n: row.n,
      ...(row.jenisCutiDipakai !== undefined ? { jenisCutiDipakai: row.jenisCutiDipakai } : {}),
      ...(row.bulanCutiDipakai !== undefined ? { bulanCutiDipakai: row.bulanCutiDipakai } : {}),
    }

    // Gabungkan dengan nama agar pegawai dengan NIP '-' atau kosong tidak tertimpa satu sama lain
    const key = `${row.nip || '-'}::${row.nama}`
    const existing = byKey.get(key)
    if (existing) {
      existing.nilaiTahunan.push(yearValue)
      continue
    }

    byKey.set(key, {
      nip: row.nip,
      nama: row.nama,
      unitKerja: row.unitKerja ?? '',
      nilaiTahunan: [yearValue],
    })
  }

  return Array.from(byKey.values())
}
