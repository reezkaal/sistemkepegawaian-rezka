import { useMemo, useState } from 'react'
import { CalendarRange, Search } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { FilterHeader } from '@/components/ui/filter-header'
import Pagination from '@/components/ui/pagination'
import { usePagedRows } from '@/components/peta-jabatan/petaJabatanUtils'
import { cn } from '@/lib/utils'
import { formatUnitLabel, normalizeBidangKey } from '@/services/petaJabatan'
import type {
  EvaluasiFormasiItem,
  Proyeksi5TahunItem,
  UsulanFormasiItem,
} from '@/types/petaJabatan'

interface PetaJabatanProyeksiTabProps {
  proyeksi5Tahun: Proyeksi5TahunItem[]
  usulanFormasi: UsulanFormasiItem[]
  evaluasiFormasi: EvaluasiFormasiItem[]
}

const PROYEKSI_YEARS = ['2026', '2027', '2028', '2029', '2030'] as const

type ProyeksiSection = 'all' | 'bup' | 'usulan' | 'evaluasi'

const inputCls =
  'h-9 w-full rounded-lg border border-input bg-background/70 px-3 text-sm text-foreground ' +
  'placeholder:text-muted-foreground/50 hover:border-border hover:bg-background ' +
  'focus:border-primary/50 focus:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ' +
  'transition-colors duration-200'

const selectCls =
  'h-9 w-full rounded-lg border border-input bg-background/70 px-3 text-sm text-foreground ' +
  'hover:border-border hover:bg-background focus:border-primary/50 focus:bg-background ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ' +
  'transition-colors duration-200 cursor-pointer'

const labelCls =
  'mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground'

const MAX_SHORT_STATUS_LEN = 26

function resolveUsulanStatusBadge(
  keterangan: string,
  terpenuhi: boolean,
): { label: string; extraNote: string | null; tone: 'success' | 'muted' } {
  const clean = keterangan.trim()
  if (clean && clean.length <= MAX_SHORT_STATUS_LEN) {
    return {
      label: clean,
      extraNote: null,
      tone: terpenuhi ? 'success' : 'muted',
    }
  }
  return {
    label: terpenuhi ? 'Terpenuhi' : 'Usulan',
    extraNote: clean || null,
    tone: terpenuhi ? 'success' : 'muted',
  }
}

function ExpandableText({ text, fallback = '-' }: { text: string; fallback?: string }) {
  const [expanded, setExpanded] = useState(false)
  const clean = text.trim()
  if (!clean) return <span>{fallback}</span>
  const isLong = clean.length > 105

  return (
    <div>
      <p className={cn(!expanded && isLong && 'line-clamp-3')} title={isLong && !expanded ? clean : undefined}>
        {clean}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-1 text-[11px] font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {expanded ? 'Ringkas' : 'Lihat semua'}
        </button>
      )}
    </div>
  )
}

export default function PetaJabatanProyeksiTab({
  proyeksi5Tahun,
  usulanFormasi,
  evaluasiFormasi,
}: PetaJabatanProyeksiTabProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [bidangFilter, setBidangFilter] = useState('')
  const [onlyImpact, setOnlyImpact] = useState(true)
  const [activeSection, setActiveSection] = useState<ProyeksiSection>('all')

  const bidangOptions = useMemo(() => {
    const keys = new Set<string>()
    for (const p of proyeksi5Tahun) {
      const k = normalizeBidangKey(p.bidang)
      if (k) keys.add(k)
    }
    for (const u of usulanFormasi) {
      const k = normalizeBidangKey(u.unitKerja)
      if (k) keys.add(k)
    }
    for (const ev of evaluasiFormasi) {
      const k = normalizeBidangKey(ev.bidang || ev.unitKerja)
      if (k) keys.add(k)
    }
    return Array.from(keys)
  }, [proyeksi5Tahun, usulanFormasi, evaluasiFormasi])

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const filteredProyeksi = useMemo(() => {
    return proyeksi5Tahun.filter((item) => {
      const itemBidangKey = normalizeBidangKey(item.bidang)
      const itemUnitLabel = formatUnitLabel(item.bidang).toLowerCase()
      if (bidangFilter && itemBidangKey !== bidangFilter) return false
      if (
        normalizedQuery &&
        !item.jabatan.toLowerCase().includes(normalizedQuery) &&
        !itemUnitLabel.includes(normalizedQuery) &&
        !item.bidang.toLowerCase().includes(normalizedQuery)
      ) {
        return false
      }
      if (onlyImpact) {
        const totalPensiun = PROYEKSI_YEARS.reduce((sum, y) => sum + item.pensiun[y], 0)
        if (totalPensiun === 0 && item.totalProyeksi5Tahun === 0 && item.selisih >= 0) {
          return false
        }
      }
      return true
    })
  }, [proyeksi5Tahun, bidangFilter, normalizedQuery, onlyImpact])

  const filteredUsulan = useMemo(() => {
    return usulanFormasi.filter((u) => {
      const uBidangKey = normalizeBidangKey(u.unitKerja)
      const uUnitLabel = formatUnitLabel(u.unitKerja).toLowerCase()
      if (bidangFilter && uBidangKey !== bidangFilter) return false
      if (!normalizedQuery) return true
      return (
        u.jabatan.toLowerCase().includes(normalizedQuery) ||
        uUnitLabel.includes(normalizedQuery) ||
        u.unitKerja.toLowerCase().includes(normalizedQuery) ||
        u.jenisPengadaan.toLowerCase().includes(normalizedQuery) ||
        u.kualifikasiPendidikan.toLowerCase().includes(normalizedQuery)
      )
    })
  }, [usulanFormasi, bidangFilter, normalizedQuery])

  const filteredEvaluasi = useMemo(() => {
    return evaluasiFormasi.filter((ev) => {
      const evBidangKey = normalizeBidangKey(ev.bidang || ev.unitKerja)
      const evUnitLabel = formatUnitLabel(ev.bidang || ev.unitKerja).toLowerCase()
      if (bidangFilter && evBidangKey !== bidangFilter) return false
      if (!normalizedQuery) return true
      return (
        ev.jabatan.toLowerCase().includes(normalizedQuery) ||
        evUnitLabel.includes(normalizedQuery) ||
        ev.bidang.toLowerCase().includes(normalizedQuery) ||
        ev.jenisPengadaan.toLowerCase().includes(normalizedQuery) ||
        ev.kualifikasiPendidikan.toLowerCase().includes(normalizedQuery)
      )
    })
  }, [evaluasiFormasi, bidangFilter, normalizedQuery])

  const bupPaging = usePagedRows(filteredProyeksi)
  const usulanPaging = usePagedRows(filteredUsulan)
  const evalPaging = usePagedRows(filteredEvaluasi)

  function resetAllPages() {
    bupPaging.resetPage()
    usulanPaging.resetPage()
    evalPaging.resetPage()
  }

  const showBupCakupan = activeSection === 'all' || activeSection === 'bup'
  const activeFilterCount = [
    searchQuery.trim(),
    bidangFilter,
    showBupCakupan && !onlyImpact ? 'all' : '',
  ].filter(Boolean).length

  function handleResetFilters() {
    setSearchQuery('')
    setBidangFilter('')
    setOnlyImpact(true)
    resetAllPages()
  }

  const totalPensiunByYear = useMemo(() => {
    return PROYEKSI_YEARS.reduce<Record<(typeof PROYEKSI_YEARS)[number], number>>(
      (acc, y) => {
        acc[y] = proyeksi5Tahun.reduce((sum, item) => sum + item.pensiun[y], 0)
        return acc
      },
      { '2026': 0, '2027': 0, '2028': 0, '2029': 0, '2030': 0 },
    )
  }, [proyeksi5Tahun])

  const totalRekrutmenByYear = useMemo(() => {
    return PROYEKSI_YEARS.reduce<Record<(typeof PROYEKSI_YEARS)[number], number>>(
      (acc, y) => {
        acc[y] = proyeksi5Tahun.reduce((sum, item) => sum + item.rekrutmen[y].total, 0)
        return acc
      },
      { '2026': 0, '2027': 0, '2028': 0, '2029': 0, '2030': 0 },
    )
  }, [proyeksi5Tahun])

  const sectionItems: Array<{ id: ProyeksiSection; label: string; count?: number }> = [
    { id: 'all', label: 'Semua Bagian' },
    { id: 'bup', label: 'Proyeksi BUP 5 Tahun', count: filteredProyeksi.length },
    { id: 'usulan', label: 'Usulan Pengadaan', count: filteredUsulan.length },
    ...(evaluasiFormasi.length > 0
      ? [{ id: 'evaluasi' as const, label: 'Evaluasi Realisasi', count: filteredEvaluasi.length }]
      : []),
  ]

  return (
    <div className="space-y-4">
      {/* Ringkasan Pensiun & Rekrutmen 2026 s.d. 2030 */}
      <Card className="overflow-hidden p-0">
        <div className="grid grid-cols-1 divide-y divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          <div className="p-3.5 sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Proyeksi Pensiun (BUP) 2026 s.d. 2030
            </p>
            <div className="mt-3 grid grid-cols-5 gap-1.5 text-center tabular-nums sm:gap-2">
              {PROYEKSI_YEARS.map((y) => (
                <div
                  key={`pen-${y}`}
                  className="rounded-lg border border-border/70 bg-muted/40 px-1 py-2"
                >
                  <p className="text-[10px] font-medium text-muted-foreground sm:text-[11px]">{y}</p>
                  <p className="mt-0.5 text-sm font-bold text-foreground sm:text-base">
                    {totalPensiunByYear[y]}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3.5 sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Proyeksi Kebutuhan Rekrutmen 2026 s.d. 2030
            </p>
            <div className="mt-3 grid grid-cols-5 gap-1.5 text-center tabular-nums sm:gap-2">
              {PROYEKSI_YEARS.map((y) => (
                <div
                  key={`rek-${y}`}
                  className="rounded-lg border border-border/70 bg-muted/40 px-1 py-2"
                >
                  <p className="text-[10px] font-medium text-muted-foreground sm:text-[11px]">{y}</p>
                  <p className="mt-0.5 text-sm font-bold text-primary sm:text-base">
                    {totalRekrutmenByYear[y]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Pilihan Sub-Bagian — membungkus rapi saat ruang sempit, segmented pill di layar lebih lebar */}
      <div
        role="group"
        aria-label="Pilih bagian proyeksi"
        className="flex w-full flex-wrap gap-1 rounded-xl border border-border bg-background/70 p-1 sm:inline-flex sm:w-auto sm:max-w-full sm:rounded-lg sm:p-0.5"
      >
        {sectionItems.map((sec) => {
          const isSelected = activeSection === sec.id
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveSection(sec.id)}
              aria-pressed={isSelected}
              className={cn(
                'inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0 sm:flex-initial sm:rounded-md',
                isSelected
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <span>{sec.label}</span>
              {sec.count !== undefined && (
                <span
                  className={cn(
                    'tabular-nums text-[11px]',
                    isSelected ? 'text-primary-foreground/85' : 'text-muted-foreground',
                  )}
                >
                  ({sec.count})
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Kartu Filter & Pencarian */}
      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="space-y-4">
            <FilterHeader activeCount={activeFilterCount} onReset={handleResetFilters} />

            <div
              className={cn(
                'grid grid-cols-1 gap-4 sm:grid-cols-2',
                showBupCakupan && 'lg:grid-cols-3',
              )}
            >
              <div>
                <label htmlFor="proyeksi-cari" className={labelCls}>
                  Cari Jabatan atau Pendidikan
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/50"
                    aria-hidden="true"
                  />
                  <input
                    id="proyeksi-cari"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value)
                      resetAllPages()
                    }}
                    placeholder="Cari nama jabatan atau kualifikasi..."
                    className={`${inputCls} pl-8`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="proyeksi-bidang" className={labelCls}>
                  Unit Kerja / Bidang
                </label>
                <select
                  id="proyeksi-bidang"
                  value={bidangFilter}
                  onChange={(e) => {
                    setBidangFilter(e.target.value)
                    resetAllPages()
                  }}
                  className={selectCls}
                >
                  <option value="">Semua Unit Kerja</option>
                  {bidangOptions.map((b) => (
                    <option key={b} value={b}>
                      {formatUnitLabel(b)}
                    </option>
                  ))}
                </select>
              </div>

              {showBupCakupan && (
                <div>
                  <label htmlFor="proyeksi-cakupan" className={labelCls}>
                    Cakupan Proyeksi BUP
                  </label>
                  <select
                    id="proyeksi-cakupan"
                    value={onlyImpact ? 'impact' : 'all'}
                    onChange={(e) => {
                      setOnlyImpact(e.target.value === 'impact')
                      bupPaging.resetPage()
                    }}
                    className={selectCls}
                  >
                    <option value="impact">Hanya formasi kurang / ada BUP / usulan</option>
                    <option value="all">Tampilkan semua formasi</option>
                  </select>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabel 1: Proyeksi 5 Tahun */}
      {(activeSection === 'all' || activeSection === 'bup') && (
        <Card className="overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3.5 sm:px-5">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Rencana Pensiun dan Kebutuhan Pegawai (2026 s.d. 2030)
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Perbandingan pegawai saat ini, kebutuhan ideal (ABK), jadwal pensiun (BUP), dan usulan rekrutmen 5 tahun.
              </p>
            </div>
            <Badge tone="muted">{filteredProyeksi.length} jabatan</Badge>
          </div>

          {/* Mode Ringkas HP (< 768px) */}
          <div className="divide-y divide-border md:hidden">
            {bupPaging.pageItems.length === 0 ? (
              <EmptyState
                icon={CalendarRange}
                title="Tidak ada baris proyeksi yang sesuai filter."
              />
            ) : (
              bupPaging.pageItems.map((row, idx) => (
                <div
                  key={`mob-p5-${row.bidang}-${row.jabatan}-${idx}`}
                  className="space-y-2.5 p-4 transition-colors hover:bg-primary-soft/30"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 break-words font-semibold leading-snug text-foreground">
                      {row.jabatan}
                    </p>
                    <Badge tone="muted" className="shrink-0">
                      {formatUnitLabel(row.bidang)}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-muted/40 px-2 py-2 text-center text-xs tabular-nums">
                    <div>
                      <p className="text-[11px] text-muted-foreground">Saat Ini</p>
                      <p className="mt-0.5 font-semibold text-foreground">{row.eksistingTotal}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground">ABK</p>
                      <p className="mt-0.5 font-semibold text-foreground">{row.kebutuhanAbk}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground">Selisih</p>
                      <p
                        className={cn(
                          'mt-0.5 font-semibold',
                          row.selisih < 0
                            ? 'text-destructive'
                            : row.selisih > 0
                              ? 'text-primary'
                              : 'text-success',
                        )}
                      >
                        {row.selisih > 0 ? `+${row.selisih}` : row.selisih}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground">Usulan</p>
                      <p className="mt-0.5 font-semibold text-primary">{row.totalProyeksi5Tahun}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5 text-center text-[11px] tabular-nums">
                    {PROYEKSI_YEARS.map((y) => (
                      <div key={`mob-bup-${idx}-${y}`} className="rounded-md bg-muted/25 py-1">
                        <span className="block text-[10px] text-muted-foreground">{y}</span>
                        <span
                          className={
                            row.pensiun[y] > 0 ? 'font-bold text-warning' : 'text-muted-foreground'
                          }
                        >
                          {row.pensiun[y]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Mode Tabel (>= 768px) */}
          <div className="hidden w-full overflow-x-auto md:block">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm lg:min-w-full">
              <thead>
                <tr className="border-b border-border bg-muted/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th scope="col" className="min-w-[140px] py-3 pl-4 pr-2">Jabatan</th>
                  <th scope="col" className="px-2 py-3">Unit Kerja</th>
                  <th scope="col" className="whitespace-nowrap px-1.5 py-3 text-right">Saat Ini</th>
                  <th scope="col" className="px-1.5 py-3 text-right">ABK</th>
                  <th scope="col" className="px-1.5 py-3 text-right">Selisih</th>
                  {PROYEKSI_YEARS.map((y) => (
                    <th key={`th-p-${y}`} scope="col" className="whitespace-nowrap px-1.5 py-3 text-center" title={`Pensiun BUP ${y}`}>
                      BUP &apos;{y.slice(2)}
                    </th>
                  ))}
                  <th scope="col" className="py-3 pl-1.5 pr-4 text-right" title="Usulan rekrutmen 5 tahun">
                    Usulan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border tabular-nums">
                {bupPaging.pageItems.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="p-0">
                      <EmptyState
                        icon={CalendarRange}
                        title="Tidak ada baris proyeksi yang sesuai filter."
                      />
                    </td>
                  </tr>
                ) : (
                  bupPaging.pageItems.map((row, idx) => (
                    <tr
                      key={`${row.bidang}-${row.jabatan}-${idx}`}
                      className="transition-colors odd:bg-card even:bg-muted/40 hover:bg-primary-soft/50"
                    >
                      <td className="max-w-[220px] py-3 pl-4 pr-2 font-medium text-foreground">
                        {row.jabatan}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 text-muted-foreground">
                        {formatUnitLabel(row.bidang)}
                      </td>
                      <td className="px-1.5 py-3 text-right text-foreground">{row.eksistingTotal}</td>
                      <td className="px-1.5 py-3 text-right text-muted-foreground">
                        {row.kebutuhanAbk}
                      </td>
                      <td
                        className={cn(
                          'px-1.5 py-3 text-right font-semibold',
                          row.selisih < 0
                            ? 'text-destructive'
                            : row.selisih > 0
                              ? 'text-primary'
                              : 'text-success',
                        )}
                      >
                        {row.selisih > 0 ? `+${row.selisih}` : row.selisih}
                      </td>
                      {PROYEKSI_YEARS.map((y) => (
                        <td
                          key={`${row.jabatan}-bup-${y}`}
                          className={cn(
                            'px-1.5 py-3 text-center',
                            row.pensiun[y] > 0
                              ? 'font-bold text-warning'
                              : 'text-muted-foreground/60',
                          )}
                        >
                          {row.pensiun[y]}
                        </td>
                      ))}
                      <td className="py-3 pl-1.5 pr-4 text-right font-semibold text-primary">
                        {row.totalProyeksi5Tahun}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={bupPaging.page}
            totalPages={bupPaging.totalPages}
            totalResults={filteredProyeksi.length}
            onPageChange={bupPaging.setPage}
            unitLabel="jabatan"
          />
        </Card>
      )}

      {/* Tabel 2: Usulan Pengadaan & Kualifikasi Pendidikan */}
      {(activeSection === 'all' || activeSection === 'usulan') && (
        <Card className="overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3.5 sm:px-5">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Rencana Usulan Pengadaan dan Syarat Pendidikan
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Daftar rencana pengadaan CPNS dan PPPK beserta jenjang serta jurusan pendidikan yang dibutuhkan.
              </p>
            </div>
            <Badge tone="muted">{filteredUsulan.length} usulan</Badge>
          </div>

          <div className="divide-y divide-border md:hidden">
            {usulanPaging.pageItems.length === 0 ? (
              <EmptyState
                icon={CalendarRange}
                title="Tidak ada data usulan formasi yang sesuai."
              />
            ) : (
              usulanPaging.pageItems.map((u, idx) => {
                const terpenuhi = u.realisasi >= u.formasi && u.formasi > 0
                const st = resolveUsulanStatusBadge(u.keterangan, terpenuhi)
                const kualifikasiFull = [
                  u.jenjangPendidikan ? `${u.jenjangPendidikan}: ${u.kualifikasiPendidikan}` : u.kualifikasiPendidikan,
                  st.extraNote,
                ]
                  .filter(Boolean)
                  .join(' · ')
                return (
                  <div
                    key={`mob-u-${u.tahun}-${u.jabatan}-${idx}`}
                    className="space-y-2 p-4 text-xs transition-colors hover:bg-primary-soft/30"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <Badge tone="muted">{u.tahun}</Badge>
                        <Badge tone="secondary">{u.jenisPengadaan}</Badge>
                      </div>
                      <Badge tone={st.tone} className="whitespace-nowrap">
                        {st.label}
                      </Badge>
                    </div>
                    <p className="break-words text-sm font-semibold text-foreground">{u.jabatan}</p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground tabular-nums">
                      <span>Unit: {formatUnitLabel(u.unitKerja)}</span>
                      <span>
                        Formasi: <strong className="text-foreground">{u.formasi}</strong>
                      </span>
                      <span>
                        Realisasi: <strong className="text-foreground">{u.realisasi}</strong>
                      </span>
                    </div>
                    {kualifikasiFull && (
                      <div className="break-words text-xs leading-relaxed text-muted-foreground">
                        <ExpandableText text={kualifikasiFull} />
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>

          <div className="hidden w-full overflow-x-auto md:block">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm lg:min-w-full">
              <thead>
                <tr className="border-b border-border bg-muted/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th scope="col" className="py-3 pl-4 pr-2">Tahun</th>
                  <th scope="col" className="px-2 py-3">Pengadaan</th>
                  <th scope="col" className="px-2.5 py-3">Jabatan</th>
                  <th scope="col" className="px-2 py-3 leading-tight">Unit Kerja</th>
                  <th scope="col" className="px-2.5 py-3 leading-tight">Kualifikasi Pendidikan</th>
                  <th scope="col" className="px-2 py-3 text-right">Formasi</th>
                  <th scope="col" className="px-2 py-3 text-right">Realisasi</th>
                  <th scope="col" className="py-3 pl-2 pr-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {usulanPaging.pageItems.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-0">
                      <EmptyState
                        icon={CalendarRange}
                        title="Tidak ada data usulan formasi yang sesuai."
                      />
                    </td>
                  </tr>
                ) : (
                  usulanPaging.pageItems.map((u, idx) => {
                    const terpenuhi = u.realisasi >= u.formasi && u.formasi > 0
                    const st = resolveUsulanStatusBadge(u.keterangan, terpenuhi)
                    const kualifikasiFull = [
                      u.jenjangPendidikan
                        ? `${u.jenjangPendidikan}: ${u.kualifikasiPendidikan || '-'}`
                        : u.kualifikasiPendidikan,
                      st.extraNote,
                    ]
                      .filter(Boolean)
                      .join(' · ')
                    return (
                      <tr
                        key={`${u.tahun}-${u.jabatan}-${idx}`}
                        className="align-top transition-colors odd:bg-card even:bg-muted/40 hover:bg-primary-soft/50"
                      >
                        <td className="py-3 pl-4 pr-2 font-semibold tabular-nums text-foreground">
                          {u.tahun}
                        </td>
                        <td className="px-2 py-3">
                          <div className="flex flex-col items-start gap-1">
                            <Badge tone="secondary" className="whitespace-nowrap">
                              {u.jenisPengadaan}
                            </Badge>
                            {u.jenisFormasi && (
                              <span className="text-[11px] leading-tight text-muted-foreground">
                                {u.jenisFormasi}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="max-w-[180px] px-2.5 py-3 font-medium text-foreground">
                          {u.jabatan}
                        </td>
                        <td className="whitespace-nowrap px-2 py-3 text-muted-foreground">
                          {formatUnitLabel(u.unitKerja)}
                        </td>
                        <td className="max-w-[230px] px-2.5 py-3 text-xs leading-relaxed text-muted-foreground">
                          <ExpandableText text={kualifikasiFull} />
                        </td>
                        <td className="px-2 py-3 text-right font-semibold tabular-nums text-foreground">
                          {u.formasi}
                        </td>
                        <td className="px-2 py-3 text-right font-semibold tabular-nums text-foreground">
                          {u.realisasi}
                        </td>
                        <td className="whitespace-nowrap py-3 pl-2 pr-4">
                          <Badge tone={st.tone} className="whitespace-nowrap">
                            {st.label}
                          </Badge>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={usulanPaging.page}
            totalPages={usulanPaging.totalPages}
            totalResults={filteredUsulan.length}
            onPageChange={usulanPaging.setPage}
            unitLabel="usulan"
          />
        </Card>
      )}

      {/* Tabel 3: Evaluasi Realisasi Formasi */}
      {evaluasiFormasi.length > 0 && (activeSection === 'all' || activeSection === 'evaluasi') && (
        <Card className="overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3.5 sm:px-5">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Realisasi Pengadaan Formasi ({evaluasiFormasi[0]?.tahun ?? 2024})
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Hasil pemenuhan usulan pengadaan pegawai pada periode sebelumnya.
              </p>
            </div>
            <Badge tone="muted">{filteredEvaluasi.length} formasi</Badge>
          </div>

          <div className="divide-y divide-border md:hidden">
            {evalPaging.pageItems.length === 0 ? (
              <EmptyState
                icon={CalendarRange}
                title="Tidak ada data evaluasi realisasi yang sesuai."
              />
            ) : (
              evalPaging.pageItems.map((ev, idx) => (
                <div
                  key={`mob-eval-${ev.jabatan}-${idx}`}
                  className="space-y-1.5 p-4 text-xs transition-colors hover:bg-primary-soft/30"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="secondary">{ev.jenisPengadaan}</Badge>
                    <Badge tone={ev.sisaFormasi === 0 ? 'success' : 'warning'}>
                      {ev.keterangan || `${ev.realisasi}/${ev.formasi}`}
                    </Badge>
                  </div>
                  <p className="break-words text-sm font-semibold text-foreground">{ev.jabatan}</p>
                  <p className="break-words text-muted-foreground">{ev.kualifikasiPendidikan}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
                    <span>{formatUnitLabel(ev.bidang || ev.unitKerja)}</span>
                    <span>
                      Formasi: <strong className="text-foreground">{ev.formasi}</strong>
                    </span>
                    <span>
                      Realisasi: <strong className="text-foreground">{ev.realisasi}</strong>
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden w-full overflow-x-auto md:block">
            <table className="w-full min-w-[700px] border-collapse text-left text-sm lg:min-w-full">
              <thead>
                <tr className="border-b border-border bg-muted/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th scope="col" className="py-3 pl-4 pr-2.5">Pengadaan</th>
                  <th scope="col" className="px-2.5 py-3">Jabatan</th>
                  <th scope="col" className="px-2.5 py-3">Kualifikasi</th>
                  <th scope="col" className="px-2.5 py-3">Unit Kerja</th>
                  <th scope="col" className="px-2 py-3 text-right">Formasi</th>
                  <th scope="col" className="px-2 py-3 text-right">Realisasi</th>
                  <th scope="col" className="py-3 pl-2.5 pr-4">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {evalPaging.pageItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-0">
                      <EmptyState
                        icon={CalendarRange}
                        title="Tidak ada data evaluasi realisasi yang sesuai."
                      />
                    </td>
                  </tr>
                ) : (
                  evalPaging.pageItems.map((ev, idx) => (
                    <tr
                      key={`eval-${ev.jabatan}-${idx}`}
                      className="align-top transition-colors odd:bg-card even:bg-muted/40 hover:bg-primary-soft/50"
                    >
                      <td className="whitespace-nowrap py-3 pl-4 pr-2.5">
                        <Badge tone="secondary" className="whitespace-nowrap">
                          {ev.jenisPengadaan}
                        </Badge>
                      </td>
                      <td className="max-w-[200px] px-2.5 py-3 font-medium text-foreground">
                        {ev.jabatan}
                      </td>
                      <td className="max-w-[210px] px-2.5 py-3 text-xs leading-relaxed text-muted-foreground">
                        <ExpandableText text={ev.kualifikasiPendidikan} />
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-3 text-muted-foreground">
                        {formatUnitLabel(ev.bidang || ev.unitKerja)}
                      </td>
                      <td className="px-2 py-3 text-right tabular-nums text-foreground">
                        {ev.formasi}
                      </td>
                      <td className="px-2 py-3 text-right font-semibold tabular-nums text-foreground">
                        {ev.realisasi}
                      </td>
                      <td className="whitespace-nowrap py-3 pl-2.5 pr-4">
                        <Badge tone={ev.sisaFormasi === 0 ? 'success' : 'warning'} className="whitespace-nowrap">
                          {ev.keterangan && ev.keterangan.length <= MAX_SHORT_STATUS_LEN
                            ? ev.keterangan
                            : ev.sisaFormasi === 0
                              ? 'Sudah terpenuhi'
                              : 'Diproses'}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={evalPaging.page}
            totalPages={evalPaging.totalPages}
            totalResults={filteredEvaluasi.length}
            onPageChange={evalPaging.setPage}
            unitLabel="formasi"
          />
        </Card>
      )}
    </div>
  )
}
