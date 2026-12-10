import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  formatShortJenisJabatan,
  getPetaJabatanData,
  resolvePetaJabatanView,
} from '@/services/petaJabatan'
import type {
  BezettingSourceMode,
  FormasiStatus,
  PetaJabatanDataset,
  PetaJabatanTab,
  ResolvedJabatanRow,
  ResolvedPetaJabatanView,
} from '@/types/petaJabatan'

export type FormasiViewMode = 'table' | 'structure'

function getCurrentJakartaYearMonth(): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date())

  const y = Number(parts.find((p) => p.type === 'year')?.value ?? new Date().getFullYear())
  const m = Number(parts.find((p) => p.type === 'month')?.value ?? new Date().getMonth() + 1)
  return { year: y, month: m }
}

interface UsePetaJabatanResult {
  dataset: PetaJabatanDataset | null
  resolved: ResolvedPetaJabatanView | null
  filteredRows: ResolvedJabatanRow[]
  activeFilledRows: ResolvedJabatanRow[]
  zeroAbkEmptyRows: ResolvedJabatanRow[]
  unfulfilledRows: ResolvedJabatanRow[]
  totalFilledCount: number
  totalUnfulfilledCount: number
  totalZeroAbkEmptyCount: number
  isLoading: boolean
  error: string | null
  refreshError: string | null
  clearRefreshError: () => void
  lastUpdated: Date | null
  refetch: () => Promise<void>
  activeTab: PetaJabatanTab
  setActiveTab: (tab: PetaJabatanTab) => void
  tahun: number
  setTahun: (tahun: number) => void
  bulan: number
  setBulan: (bulan: number) => void
  availableYears: number[]
  sourceMode: BezettingSourceMode
  setSourceMode: (mode: BezettingSourceMode) => void
  searchQuery: string
  setSearchQuery: (value: string) => void
  unitFilter: string
  setUnitFilter: (value: string) => void
  jenisFilter: string
  setJenisFilter: (value: string) => void
  statusFilter: FormasiStatus | ''
  setStatusFilter: (value: FormasiStatus | '') => void
  viewMode: FormasiViewMode
  setViewMode: (mode: FormasiViewMode) => void
  unitOptions: string[]
  jenisOptions: string[]
  selectedJabatan: ResolvedJabatanRow | null
  setSelectedJabatan: (row: ResolvedJabatanRow | null) => void
  resetFilters: () => void
}

export function usePetaJabatan(): UsePetaJabatanResult {
  const jakartaNow = useMemo(() => getCurrentJakartaYearMonth(), [])

  const [dataset, setDataset] = useState<PetaJabatanDataset | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshError, setRefreshError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const [activeTab, setActiveTab] = useState<PetaJabatanTab>('aktif')
  const [tahun, setTahun] = useState<number>(jakartaNow.year)
  const [bulan, setBulan] = useState<number>(jakartaNow.month)
  const [sourceMode, setSourceMode] = useState<BezettingSourceMode>('snapshot')

  const [searchQuery, setSearchQuery] = useState('')
  const [unitFilter, setUnitFilter] = useState('')
  const [jenisFilter, setJenisFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<FormasiStatus | ''>('')
  const [viewMode, setViewMode] = useState<FormasiViewMode>('structure')
  const [selectedJabatan, setSelectedJabatan] = useState<ResolvedJabatanRow | null>(null)

  const clearRefreshError = useCallback(() => setRefreshError(null), [])

  const loadData = useCallback(async (isRefresh = false) => {
    setIsLoading(true)
    if (isRefresh) {
      setRefreshError(null)
    } else {
      setError(null)
    }

    try {
      const result = await getPetaJabatanData(isRefresh ? { forceRefresh: true } : undefined)
      setDataset(result)
      setLastUpdated(new Date())

      if (!isRefresh && result.availableYears.length > 0) {
        const defaultYear = result.availableYears.includes(result.currentYear)
          ? result.currentYear
          : result.availableYears.includes(jakartaNow.year)
            ? jakartaNow.year
            : result.availableYears[result.availableYears.length - 1]
        setTahun(defaultYear)
        setBulan(result.currentMonth || jakartaNow.month)
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Gagal memuat data Peta Jabatan.'
      if (isRefresh) {
        setRefreshError(msg)
      } else {
        setError(msg)
      }
    } finally {
      setIsLoading(false)
    }
  }, [jakartaNow.month, jakartaNow.year])

  useEffect(() => {
    void loadData(false)
  }, [loadData])

  const refetch = useCallback(async () => {
    await loadData(true)
  }, [loadData])

  const availableYears = useMemo(() => {
    if (!dataset || dataset.availableYears.length === 0) {
      return [2024, 2025, 2026]
    }
    return dataset.availableYears
  }, [dataset])

  const resolved = useMemo(() => {
    if (!dataset) return null
    return resolvePetaJabatanView(dataset, tahun, bulan, sourceMode)
  }, [dataset, tahun, bulan, sourceMode])

  const unitOptions = useMemo(() => {
    if (!resolved) return []
    const order = ['Pimpinan', 'Bagian Umum', 'Bidang Pendidikan', 'Bidang Pelatihan']
    const uniq = Array.from(new Set(resolved.rows.map((r) => r.unitKerja)))
    return uniq.sort((a, b) => {
      const ia = order.indexOf(a)
      const ib = order.indexOf(b)
      if (ia !== -1 && ib !== -1) return ia - ib
      if (ia !== -1) return -1
      if (ib !== -1) return 1
      return a.localeCompare(b, 'id')
    })
  }, [resolved])

  const jenisOptions = useMemo(() => {
    if (!resolved) return []
    return Array.from(
      new Set(resolved.rows.map((r) => formatShortJenisJabatan(r.jenisJabatan)).filter((v) => v !== '-')),
    )
  }, [resolved])

  const filteredRows = useMemo(() => {
    if (!resolved) return []
    const q = searchQuery.trim().toLowerCase()

    return resolved.rows.filter((row) => {
      if (unitFilter && row.unitKerja !== unitFilter) return false
      if (jenisFilter && formatShortJenisJabatan(row.jenisJabatan) !== jenisFilter) return false
      if (statusFilter && row.statusFormasi !== statusFilter) return false
      if (q) {
        const matchJabatan = row.jabatan.toLowerCase().includes(q)
        const matchUnit = row.unitKerja.toLowerCase().includes(q)
        const matchPemangku =
          row.pemangkuPnsList.some((p) => p.nama.toLowerCase().includes(q)) ||
          row.pemangkuPppkList.some((p) => p.nama.toLowerCase().includes(q)) ||
          row.proyeksiHasilAkhir.some((p) => p.nama.toLowerCase().includes(q))
        if (!matchJabatan && !matchUnit && !matchPemangku) return false
      }
      return true
    })
  }, [resolved, unitFilter, jenisFilter, statusFilter, searchQuery])

  // Tab 1: Jabatan aktif Pusbang yang sudah ada pemangkunya (terisi > 0)
  const activeFilledRows = useMemo(
    () => filteredRows.filter((row) => row.bezettingTotal > 0),
    [filteredRows],
  )

  // Jabatan aktif tanpa kuota ABK & belum ada pemangku (ABK = 0, Terisi = 0)
  const zeroAbkEmptyRows = useMemo(() => {
    if (!resolved) return []
    if (statusFilter && statusFilter !== 'kebutuhan_kosong') return []
    const q = searchQuery.trim().toLowerCase()
    return resolved.rows.filter((row) => {
      if (row.kebutuhanTotal !== 0 || row.bezettingTotal !== 0) return false
      if (unitFilter && row.unitKerja !== unitFilter) return false
      if (jenisFilter && formatShortJenisJabatan(row.jenisJabatan) !== jenisFilter) return false
      if (q && !row.jabatan.toLowerCase().includes(q) && !row.unitKerja.toLowerCase().includes(q)) {
        return false
      }
      return true
    })
  }, [resolved, statusFilter, unitFilter, jenisFilter, searchQuery])

  // Tab 2: Jabatan belum terpenuhi / minus (Kosong total 0 terisi + Kurang formasi)
  const unfulfilledRows = useMemo(
    () =>
      filteredRows
        .filter((row) => row.statusFormasi === 'lowong_total' || row.statusFormasi === 'kurang')
        .sort((a, b) => {
          if (a.statusFormasi === 'lowong_total' && b.statusFormasi !== 'lowong_total') return -1
          if (a.statusFormasi !== 'lowong_total' && b.statusFormasi === 'lowong_total') return 1
          if (a.selisihTotal !== b.selisihTotal) return a.selisihTotal - b.selisihTotal
          return a.jabatan.localeCompare(b.jabatan, 'id')
        }),
    [filteredRows],
  )

  const totalFilledCount = useMemo(
    () => (resolved ? resolved.rows.filter((r) => r.bezettingTotal > 0).length : 0),
    [resolved],
  )

  const totalUnfulfilledCount = useMemo(
    () =>
      resolved
        ? resolved.rows.filter(
            (r) => r.statusFormasi === 'lowong_total' || r.statusFormasi === 'kurang',
          ).length
        : 0,
    [resolved],
  )

  const totalZeroAbkEmptyCount = useMemo(
    () =>
      resolved
        ? resolved.rows.filter((r) => r.kebutuhanTotal === 0 && r.bezettingTotal === 0).length
        : 0,
    [resolved],
  )

  // Sinkronkan drawer item jika filter/tahun/bulan berubah saat drawer terbuka
  const activeSelectedJabatan = useMemo(() => {
    if (!selectedJabatan || !resolved) return null
    return resolved.rows.find((r) => r.id === selectedJabatan.id) ?? null
  }, [selectedJabatan, resolved])

  const resetFilters = useCallback(() => {
    setSearchQuery('')
    setUnitFilter('')
    setJenisFilter('')
    setStatusFilter('')
  }, [])

  return {
    dataset,
    resolved,
    filteredRows,
    activeFilledRows,
    zeroAbkEmptyRows,
    unfulfilledRows,
    totalFilledCount,
    totalUnfulfilledCount,
    totalZeroAbkEmptyCount,
    isLoading,
    error,
    refreshError,
    clearRefreshError,
    lastUpdated,
    refetch,
    activeTab,
    setActiveTab,
    tahun,
    setTahun,
    bulan,
    setBulan,
    availableYears,
    sourceMode,
    setSourceMode,
    searchQuery,
    setSearchQuery,
    unitFilter,
    setUnitFilter,
    jenisFilter,
    setJenisFilter,
    statusFilter,
    setStatusFilter,
    viewMode,
    setViewMode,
    unitOptions,
    jenisOptions,
    selectedJabatan: activeSelectedJabatan,
    setSelectedJabatan,
    resetFilters,
  }
}
