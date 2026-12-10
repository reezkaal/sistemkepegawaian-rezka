export type UnitGroupKode =
  | 'PIMPINAN'
  | 'BAGIAN UMUM'
  | 'BIDANG PENDIDIKAN'
  | 'BIDANG PELATIHAN'
  | string

export type FormasiStatus =
  | 'lowong_total'
  | 'kurang'
  | 'terpenuhi'
  | 'surplus'
  | 'kebutuhan_kosong'

export type PetaJabatanTab = 'aktif' | 'belum_terpenuhi' | 'proyeksi' | 'tusi' | 'anjab'

export type BezettingSourceMode = 'duk' | 'snapshot'

export interface FormasiTahunValue {
  exist: boolean
  kebutuhanPns: number
  kebutuhanPppk: number
}

export interface JabatanFormasiItem {
  id: string
  unitGroup: UnitGroupKode
  bidang: string
  unitKerja: string
  jabatan: string
  jenisJabatan: string
  kelasJabatan: number | null
  perTahun: Record<string, FormasiTahunValue>
}

export interface DukPetaPegawaiItem {
  nama: string
  nip: string
  golongan: string
  jabatan: string
  kelasJabatan: string
  eselon: string
  status: string
  satker: string
  bidangBagian: string
  statusAktifSaatIni: boolean
  aktifPerTahun: Record<string, number[]>
}

export interface PemangkuSnapshotItem {
  bidang: string
  jabatan: string
  bezettingPns: number
  pemangkuPns: string[]
  bezettingPppk: number
  pemangkuPppk: string[]
  asnEksisting: number
  kebutuhanAbk: number
  selisih: number
  proyeksiPengajuan: string[]
  proyeksiHasilAkhir: string[]
}

export interface MonitoringAnjabItem {
  bidang: string
  jabatan: string
  bazeting: number
  anjab: number | null
  anjabRaw: string | null
  selisih: number
}

export interface ProyeksiRekrutmenYear {
  cpns: number
  polbit: number
  stan: number
  pppk: number
  total: number
}

export interface Proyeksi5TahunItem {
  bidang: string
  jabatan: string
  eksistingPns: number
  eksistingPppk: number
  eksistingPppkPw: number
  eksistingTotal: number
  kebutuhanAbk: number
  selisih: number
  pensiun: Record<'2026' | '2027' | '2028' | '2029' | '2030', number>
  rekrutmen: Record<'2026' | '2027' | '2028' | '2029' | '2030', ProyeksiRekrutmenYear>
  totalProyeksi5Tahun: number
}

export interface UsulanFormasiItem {
  tahun: number
  jenisPengadaan: string
  jenisFormasi: string
  jabatan: string
  jenjangPendidikan: string
  kualifikasiPendidikan: string
  formasi: number
  unitKerja: string
  realisasi: number
  keterangan: string
}

export interface EvaluasiFormasiItem {
  tahun: number
  jenisPengadaan: string
  jenisFormasi: string
  jabatan: string
  kualifikasiPendidikan: string
  formasi: number
  realisasi: number
  sisaFormasi: number
  unitKerja: string
  bidang: string
  keterangan: string
}

export interface TusiButirItem {
  uraian: string
  anggota: string[]
}

export interface TusiTimItem {
  namaTim: string
  bidang: string
  unitKerja: string
  butirTusi: TusiButirItem[]
}

export interface PetaJabatanDataset {
  generatedAt: string
  currentYear: number
  currentMonth: number
  availableYears: number[]
  jabatanFormasi: JabatanFormasiItem[]
  dukPegawai: DukPetaPegawaiItem[]
  pemangkuSnapshot: PemangkuSnapshotItem[]
  monitoringAnjab: MonitoringAnjabItem[]
  proyeksi5Tahun: Proyeksi5TahunItem[]
  usulanFormasi: UsulanFormasiItem[]
  evaluasiFormasi: EvaluasiFormasiItem[]
  tusiTim: TusiTimItem[]
}

export interface PemangkuPersonLink {
  nama: string
  nip: string | null
  status: string
  golongan?: string
}

export interface ResolvedJabatanRow {
  id: string
  unitGroup: UnitGroupKode
  bidang: string
  unitKerja: string
  jabatan: string
  jenisJabatan: string
  kelasJabatan: number | null
  kebutuhanPns: number
  kebutuhanPppk: number
  kebutuhanTotal: number
  bezettingPns: number
  bezettingPppk: number
  bezettingTotal: number
  selisihPns: number
  selisihPppk: number
  selisihTotal: number
  persentaseTerisi: number | null
  statusFormasi: FormasiStatus
  pemangkuPnsList: PemangkuPersonLink[]
  pemangkuPppkList: PemangkuPersonLink[]
  proyeksiPengajuan: PemangkuPersonLink[]
  proyeksiHasilAkhir: PemangkuPersonLink[]
  anjabInfo?: MonitoringAnjabItem
  proyeksi5Tahun?: Proyeksi5TahunItem
  usulanTerkait: UsulanFormasiItem[]
  evaluasiTerkait: EvaluasiFormasiItem[]
}

export interface PetaJabatanSummary {
  totalJabatanAktif: number
  totalKebutuhanAbk: number
  totalKebutuhanPns: number
  totalKebutuhanPppk: number
  totalBezetting: number
  totalBezettingPns: number
  totalBezettingPppk: number
  totalGap: number
  totalLowongTotal: number
  totalKurang: number
  totalTerpenuhi: number
  totalSurplus: number
  totalKebutuhanKosong: number
  persentaseTerisi: number
  dukActiveCountForPeriod: number
}

export interface UnmatchedDukEmployee {
  nama: string
  nip: string
  jabatan: string
  bidangBagian: string
  status: string
  golongan: string
}

export interface ResolvedPetaJabatanView {
  rows: ResolvedJabatanRow[]
  summary: PetaJabatanSummary
  activeSourceUsed: BezettingSourceMode
  isDukEmptyForSelectedPeriod: boolean
  isOnlyPimpinanExistForYear: boolean
  unmatchedDukEmployees: UnmatchedDukEmployee[]
  employeeLinkMap: Record<string, PemangkuPersonLink>
  employeeTusiMap: Record<string, string[]>
}

export const BULAN_OPTIONS = [
  { value: 1, label: 'Januari' },
  { value: 2, label: 'Februari' },
  { value: 3, label: 'Maret' },
  { value: 4, label: 'April' },
  { value: 5, label: 'Mei' },
  { value: 6, label: 'Juni' },
  { value: 7, label: 'Juli' },
  { value: 8, label: 'Agustus' },
  { value: 9, label: 'September' },
  { value: 10, label: 'Oktober' },
  { value: 11, label: 'November' },
  { value: 12, label: 'Desember' },
] as const
