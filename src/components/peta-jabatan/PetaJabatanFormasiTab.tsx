import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  AlertCircle,
  ArrowRight,
  Info,
  ChevronDown,
  Layers,
  List,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import Pagination from '@/components/ui/pagination'
import PetaJabatanFilterCard from '@/components/peta-jabatan/PetaJabatanFilterCard'
import { InlinePemangkuList } from '@/components/peta-jabatan/petaJabatanShared'
import {
  formatSelisih,
  selisihTextClass,
  statusBadge,
  usePagedRows,
} from '@/components/peta-jabatan/petaJabatanUtils'
import { cn } from '@/lib/utils'
import { formatShortJenisJabatan } from '@/services/petaJabatan'
import type {
  FormasiStatus,
  ResolvedJabatanRow,
  UnmatchedDukEmployee,
} from '@/types/petaJabatan'

interface PetaJabatanFormasiTabProps {
  rows: ResolvedJabatanRow[]
  zeroAbkEmptyRows: ResolvedJabatanRow[]
  unmatchedDukEmployees: UnmatchedDukEmployee[]
  employeeTusiMap: Record<string, string[]>
  searchQuery: string
  onSearchQueryChange: (v: string) => void
  unitFilter: string
  onUnitFilterChange: (v: string) => void
  jenisFilter: string
  onJenisFilterChange: (v: string) => void
  statusFilter: FormasiStatus | ''
  onStatusFilterChange: (v: FormasiStatus | '') => void
  unitOptions: string[]
  jenisOptions: string[]
  tahun: number
  onTahunChange: (v: number) => void
  availableYears: number[]
  onResetFilters: () => void
  onSelectJabatan: (row: ResolvedJabatanRow) => void
  periodeLabel: string
  isLoading?: boolean
}

const STATUS_OPTIONS: Array<{ value: FormasiStatus; label: string }> = [
  { value: 'terpenuhi', label: 'Sudah pas (terpenuhi)' },
  { value: 'kurang', label: 'Masih kurang sebagian' },
  { value: 'surplus', label: 'Melebihi kebutuhan' },
  { value: 'kebutuhan_kosong', label: 'Tanpa kuota ABK (0/0)' },
]

const UNIT_ORDER: Array<{ key: string; label: string }> = [
  { key: 'PIMPINAN', label: 'Pimpinan' },
  { key: 'BAGIAN UMUM', label: 'Bagian Umum' },
  { key: 'BIDANG PENDIDIKAN', label: 'Bidang Pendidikan' },
  { key: 'BIDANG PELATIHAN', label: 'Bidang Pelatihan' },
]

interface UnitSection {
  key: string
  label: string
  rows: ResolvedJabatanRow[]
  totalBezetting: number
  totalKebutuhan: number
}

export default function PetaJabatanFormasiTab({
  rows,
  zeroAbkEmptyRows,
  unmatchedDukEmployees,
  employeeTusiMap,
  searchQuery,
  onSearchQueryChange,
  unitFilter,
  onUnitFilterChange,
  jenisFilter,
  onJenisFilterChange,
  statusFilter,
  onStatusFilterChange,
  unitOptions,
  jenisOptions,
  tahun,
  onTahunChange,
  availableYears,
  onResetFilters,
  onSelectJabatan,
  periodeLabel,
  isLoading = false,
}: PetaJabatanFormasiTabProps) {
  const [showZeroAbk, setShowZeroAbk] = useState(false)
  const [showUnmatched, setShowUnmatched] = useState(false)
  const [groupMode, setGroupMode] = useState<'unit' | 'flat'>('unit')
  const [collapsedUnits, setCollapsedUnits] = useState<Record<string, boolean>>({})

  // Jika user memilih filter "Tanpa kuota ABK (0/0)", gabungkan juga baris ABK=0 yang belum terisi.
  const activeRows = useMemo(
    () => (statusFilter === 'kebutuhan_kosong' ? [...rows, ...zeroAbkEmptyRows] : rows),
    [statusFilter, rows, zeroAbkEmptyRows],
  )
  const { page, totalPages, pageItems, setPage, resetPage } = usePagedRows(activeRows)
  const hasActiveFilter = Boolean(searchQuery.trim() || unitFilter || jenisFilter || statusFilter)

  const unitSections = useMemo<UnitSection[]>(() => {
    const byKey = new Map<string, { label: string; rows: ResolvedJabatanRow[] }>()
    for (const r of activeRows) {
      const label = (r.unitKerja || 'Lainnya').trim()
      const key = label.toUpperCase()
      const entry = byKey.get(key)
      if (entry) {
        entry.rows.push(r)
      } else {
        byKey.set(key, { label, rows: [r] })
      }
    }

    const ordered: UnitSection[] = []
    for (const spec of UNIT_ORDER) {
      const found = byKey.get(spec.key)
      if (!found) continue
      byKey.delete(spec.key)
      ordered.push({
        key: spec.key,
        label: found.label,
        rows: found.rows,
        totalBezetting: found.rows.reduce((s, r) => s + r.bezettingTotal, 0),
        totalKebutuhan: found.rows.reduce((s, r) => s + r.kebutuhanTotal, 0),
      })
    }

    for (const [key, found] of byKey.entries()) {
      ordered.push({
        key,
        label: found.label,
        rows: found.rows,
        totalBezetting: found.rows.reduce((s, r) => s + r.bezettingTotal, 0),
        totalKebutuhan: found.rows.reduce((s, r) => s + r.kebutuhanTotal, 0),
      })
    }

    return ordered
  }, [activeRows])

  const allUnitsCollapsed =
    unitSections.length > 0 && unitSections.every((sec) => Boolean(collapsedUnits[sec.key]))

  function toggleUnitSection(key: string) {
    setCollapsedUnits((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  function toggleAllUnits() {
    if (allUnitsCollapsed) {
      setCollapsedUnits({})
      return
    }
    const next: Record<string, boolean> = {}
    for (const sec of unitSections) next[sec.key] = true
    setCollapsedUnits(next)
  }

  function renderEmptyState() {
    return (
      <EmptyState
        icon={Users}
        title={`Data jabatan tidak ditemukan pada ${periodeLabel}.`}
        action={
          hasActiveFilter ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onResetFilters()
                resetPage()
              }}
            >
              Reset Filter
            </Button>
          ) : undefined
        }
      />
    )
  }

  function renderMobileCards(items: ResolvedJabatanRow[]) {
    return (
      <div className="divide-y divide-border md:hidden">
        {items.map((row) => {
          const st = statusBadge(row.statusFormasi)
          return (
            <div
              key={`mob-${row.id}`}
              className="space-y-3 p-4 transition-colors hover:bg-primary-soft/30"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words font-semibold text-foreground">{row.jabatan}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {row.unitKerja}
                    {row.kelasJabatan !== null ? `, Kelas ${row.kelasJabatan}` : ''}
                  </p>
                </div>
                <Badge tone={st.tone} className="shrink-0 whitespace-nowrap">
                  {st.label}
                </Badge>
              </div>

              <div>
                <p className="mb-1 text-[11px] font-medium text-muted-foreground">
                  Pemegang jabatan saat ini ({row.bezettingTotal})
                </p>
                <InlinePemangkuList
                  row={row}
                  employeeTusiMap={employeeTusiMap}
                  onSelectJabatan={onSelectJabatan}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <p className="text-xs tabular-nums text-muted-foreground">
                  Terisi{' '}
                  <span className="font-medium text-foreground">
                    {row.bezettingTotal}/{row.kebutuhanTotal}
                  </span>
                  , selisih{' '}
                  <span className={selisihTextClass(row.selisihTotal)}>
                    {formatSelisih(row.selisihTotal)}
                  </span>
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  onClick={() => onSelectJabatan(row)}
                >
                  Detail
                  <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  function renderMobileSkeletonCards() {
    return (
      <div className="divide-y divide-border md:hidden" aria-busy="true" aria-label="Memuat daftar jabatan">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-2.5 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 space-y-1.5">
                <div className="h-4 w-3/4 animate-pulse rounded bg-accent" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-accent" />
              </div>
              <div className="h-5 w-20 shrink-0 animate-pulse rounded-full bg-accent" />
            </div>
            <div className="h-3 w-2/3 animate-pulse rounded bg-accent" />
          </div>
        ))}
      </div>
    )
  }

  function renderDesktopTable(items: ResolvedJabatanRow[], loading = false) {
    return (
      <div className="hidden w-full overflow-x-auto md:block">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm lg:min-w-full">
          <thead>
            <tr className="border-b border-border bg-muted/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <th scope="col" className="py-3 pl-4 pr-2.5">Jabatan</th>
              <th scope="col" className="px-2 py-3 text-center">Kls</th>
              <th scope="col" className="px-2.5 py-3">Pemegang Jabatan</th>
              <th scope="col" className="whitespace-nowrap px-2.5 py-3">Terisi / ABK</th>
              <th scope="col" className="px-2 py-3">Selisih</th>
              <th scope="col" className="px-2.5 py-3">Kondisi</th>
              <th scope="col" className="py-3 pl-2.5 pr-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i}>
                  <td className="py-3 pl-4 pr-2.5">
                    <div className="space-y-1.5">
                      <div className="h-4 w-48 animate-pulse rounded bg-accent" />
                      <div className="h-3 w-32 animate-pulse rounded bg-accent" />
                    </div>
                  </td>
                  <td className="px-2 py-3"><div className="mx-auto h-4 w-6 animate-pulse rounded bg-accent" /></td>
                  <td className="px-2.5 py-3"><div className="h-4 w-36 animate-pulse rounded bg-accent" /></td>
                  <td className="px-2.5 py-3"><div className="h-4 w-14 animate-pulse rounded bg-accent" /></td>
                  <td className="px-2 py-3"><div className="h-4 w-8 animate-pulse rounded bg-accent" /></td>
                  <td className="px-2.5 py-3"><div className="h-5 w-20 animate-pulse rounded-full bg-accent" /></td>
                  <td className="py-3 pl-2.5 pr-4"><div className="ml-auto h-7 w-16 animate-pulse rounded-md bg-accent" /></td>
                </tr>
              ))
            ) : (
              items.map((row) => {
                const st = statusBadge(row.statusFormasi)
                return (
                  <tr
                    key={row.id}
                    className="align-top transition-colors odd:bg-card even:bg-muted/40 hover:bg-primary-soft/50"
                  >
                    <td className="max-w-[260px] py-3 pl-4 pr-2.5">
                      <p className="font-medium text-foreground">{row.jabatan}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {row.unitKerja} · {formatShortJenisJabatan(row.jenisJabatan)}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-2 py-3 text-center tabular-nums text-muted-foreground">
                      {row.kelasJabatan ?? '-'}
                    </td>
                    <td className="max-w-[230px] px-2.5 py-3">
                      <InlinePemangkuList
                        row={row}
                        employeeTusiMap={employeeTusiMap}
                        onSelectJabatan={onSelectJabatan}
                      />
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-3 tabular-nums">
                      <span className="font-medium text-foreground">{row.bezettingTotal}</span>
                      <span className="text-muted-foreground"> / {row.kebutuhanTotal}</span>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        PNS {row.bezettingPns}, PPPK {row.bezettingPppk}
                      </p>
                    </td>
                    <td
                      className={cn(
                        'whitespace-nowrap px-2 py-3 tabular-nums',
                        selisihTextClass(row.selisihTotal),
                      )}
                    >
                      {formatSelisih(row.selisihTotal)}
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-3">
                      <Badge tone={st.tone} className="whitespace-nowrap">
                        {st.label}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap py-3 pl-2.5 pr-4 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onSelectJabatan(row)}
                      >
                        Detail
                        <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-3 sm:p-4">
          <PetaJabatanFilterCard
            searchQuery={searchQuery}
            onSearchQueryChange={(v) => {
              onSearchQueryChange(v)
              resetPage()
            }}
            searchLabel="Cari Jabatan atau Pegawai"
            searchPlaceholder="Cari nama jabatan atau nama pegawai..."
            tahun={tahun}
            onTahunChange={(v) => {
              onTahunChange(v)
              resetPage()
            }}
            availableYears={availableYears}
            unitFilter={unitFilter}
            onUnitFilterChange={(v) => {
              onUnitFilterChange(v)
              resetPage()
            }}
            unitOptions={unitOptions}
            jenisFilter={jenisFilter}
            onJenisFilterChange={(v) => {
              onJenisFilterChange(v)
              resetPage()
            }}
            jenisOptions={jenisOptions}
            statusFilter={statusFilter}
            onStatusFilterChange={(v) => {
              onStatusFilterChange(v as FormasiStatus | '')
              resetPage()
            }}
            statusOptions={STATUS_OPTIONS}
            statusAllLabel="Semua Kondisi"
            onReset={() => {
              onResetFilters()
              resetPage()
            }}
          />
        </CardContent>
      </Card>

      {/* Toolbar Pilihan Mode Daftar: Per Unit Kerja (Dropdown) vs Semua Daftar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Pilih tampilan daftar jabatan"
          className="inline-flex rounded-lg border border-border bg-background/70 p-0.5"
        >
          <button
            type="button"
            onClick={() => setGroupMode('unit')}
            aria-pressed={groupMode === 'unit'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              groupMode === 'unit'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Per Unit Kerja ({unitSections.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setGroupMode('flat')}
            aria-pressed={groupMode === 'flat'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              groupMode === 'flat'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Semua Daftar ({activeRows.length})</span>
          </button>
        </div>

        {groupMode === 'unit' && unitSections.length > 0 && (
          <button
            type="button"
            onClick={toggleAllUnits}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronDown
              className={cn('h-3.5 w-3.5 transition-transform', allUnitsCollapsed && '-rotate-90')}
              aria-hidden="true"
            />
            <span>{allUnitsCollapsed ? 'Buka Semua Bagian' : 'Tutup Semua Bagian'}</span>
          </button>
        )}
      </div>

      {isLoading ? (
        <Card className="overflow-hidden p-0">
          {renderMobileSkeletonCards()}
          {renderDesktopTable([], true)}
        </Card>
      ) : activeRows.length === 0 ? (
        <Card className="overflow-hidden p-0">{renderEmptyState()}</Card>
      ) : groupMode === 'unit' ? (
        <div className="space-y-3">
          {unitSections.map((section) => {
            const isOpen = !collapsedUnits[section.key]
            const panelId = `pj-unit-panel-${section.key.replace(/\s+/g, '-').toLowerCase()}`
            return (
              <Card key={section.key} className="overflow-hidden p-0">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleUnitSection(section.key)}
                  className={cn(
                    'flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                    isOpen && 'border-b border-border bg-muted/30',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 shrink-0 text-primary transition-transform duration-200',
                        !isOpen && '-rotate-90',
                      )}
                      aria-hidden="true"
                    />
                    <span className="font-semibold text-foreground">{section.label}</span>
                    <Badge tone="muted" className="tabular-nums">
                      {section.rows.length} jabatan
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-xs tabular-nums text-muted-foreground">
                    <span>
                      Terisi{' '}
                      <strong className="text-foreground">{section.totalBezetting}</strong>
                      {' / '}
                      {section.totalKebutuhan} ABK
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div id={panelId}>
                    {renderMobileCards(section.rows)}
                    {renderDesktopTable(section.rows)}
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      ) : (
        <Card className="overflow-hidden p-0">
          {renderMobileCards(pageItems)}
          {renderDesktopTable(pageItems)}

          <Pagination
            page={page}
            totalPages={totalPages}
            totalResults={activeRows.length}
            onPageChange={setPage}
            unitLabel="jabatan"
          />
        </Card>
      )}

      {/* Jabatan aktif tanpa kuota ABK & belum terisi (0/0) agar total 69 jabatan aktif 100% terlihat */}
      {statusFilter !== 'kebutuhan_kosong' && zeroAbkEmptyRows.length > 0 && (
        <Card className="overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-muted/35 px-4 py-3 text-xs">
            <div className="flex items-start gap-2 text-foreground sm:items-center">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary sm:mt-0" aria-hidden="true" />
              <span className="font-medium">
                {zeroAbkEmptyRows.length} jabatan aktif tercatat tanpa kuota ABK pada tahun {tahun} (0 kebutuhan, 0 terisi)
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-expanded={showZeroAbk}
              onClick={() => setShowZeroAbk((prev) => !prev)}
            >
              {showZeroAbk ? 'Sembunyikan' : 'Lihat daftar'}
            </Button>
          </div>

          {showZeroAbk && (
            <div className="border-t border-border">
              {/* Mobile (< 768px) */}
              <div className="divide-y divide-border md:hidden">
                {zeroAbkEmptyRows.map((row) => (
                  <div
                    key={`zero-mob-${row.id}`}
                    className="flex items-center justify-between gap-3 p-4 transition-colors hover:bg-primary-soft/30"
                  >
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold text-foreground">
                        {row.jabatan}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {row.unitKerja}
                        {row.kelasJabatan !== null ? `, Kelas ${row.kelasJabatan}` : ''}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="shrink-0"
                      onClick={() => onSelectJabatan(row)}
                    >
                      Detail
                      <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              </div>

              {/* Desktop (>= 768px) */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="whitespace-nowrap border-b border-border bg-muted/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <th scope="col" className="px-4 py-3">Jabatan</th>
                      <th scope="col" className="px-4 py-3">Unit Kerja</th>
                      <th scope="col" className="px-4 py-3">Kelas</th>
                      <th scope="col" className="px-4 py-3">Kondisi</th>
                      <th scope="col" className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {zeroAbkEmptyRows.map((row) => (
                      <tr
                        key={`zero-${row.id}`}
                        className="transition-colors odd:bg-card even:bg-muted/40 hover:bg-primary-soft/50"
                      >
                        <td className="px-4 py-3 font-medium text-foreground">{row.jabatan}</td>
                        <td className="px-4 py-3 text-muted-foreground">{row.unitKerja}</td>
                        <td className="px-4 py-3 tabular-nums text-muted-foreground">
                          {row.kelasJabatan ?? '-'}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone="muted">Tanpa kuota ABK (0/0)</Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onSelectJabatan(row)}
                          >
                            Detail
                            <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Card>
      )}

      {unmatchedDukEmployees.length > 0 && (
        <Card className="overflow-hidden border-warning/40 p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-warning/10 px-4 py-3 text-xs">
            <div className="flex items-start gap-2 text-foreground sm:items-center">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning sm:mt-0" aria-hidden="true" />
              <span className="font-medium">
                {unmatchedDukEmployees.length} pegawai aktif saat ini berada pada jabatan yang belum/tidak aktif di tahun {tahun}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-expanded={showUnmatched}
              onClick={() => setShowUnmatched((prev) => !prev)}
            >
              {showUnmatched ? 'Sembunyikan' : 'Lihat daftar'}
            </Button>
          </div>

          {showUnmatched && (
            <div className="border-t border-border">
              {/* Mobile (< 768px) */}
              <div className="divide-y divide-border md:hidden">
                {unmatchedDukEmployees.map((emp) => (
                  <div
                    key={`mob-unm-${emp.nip}-${emp.nama}`}
                    className="space-y-1.5 p-4 text-xs transition-colors hover:bg-primary-soft/30"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/pegawai/${encodeURIComponent(emp.nip || '-')}?nama=${encodeURIComponent(emp.nama)}`}
                        state={{ from: '/peta-jabatan' }}
                        className="break-words text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {emp.nama}
                      </Link>
                      <Badge tone="muted" className="shrink-0">
                        {emp.status}
                      </Badge>
                    </div>
                    <p className="break-words text-muted-foreground">{emp.jabatan}</p>
                    <p className="text-[11px] text-muted-foreground">{emp.bidangBagian}</p>
                  </div>
                ))}
              </div>

              {/* Desktop (>= 768px) */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="whitespace-nowrap border-b border-border bg-muted/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <th scope="col" className="px-4 py-3">Nama Pegawai</th>
                      <th scope="col" className="px-4 py-3">Status</th>
                      <th scope="col" className="px-4 py-3">Unit Kerja</th>
                      <th scope="col" className="px-4 py-3">Jabatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {unmatchedDukEmployees.map((emp) => (
                      <tr
                        key={`${emp.nip}-${emp.nama}`}
                        className="transition-colors odd:bg-card even:bg-muted/40 hover:bg-primary-soft/50"
                      >
                        <td className="px-4 py-3 font-medium">
                          <Link
                            to={`/pegawai/${encodeURIComponent(emp.nip || '-')}?nama=${encodeURIComponent(emp.nama)}`}
                            state={{ from: '/peta-jabatan' }}
                            className="text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {emp.nama}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{emp.status}</td>
                        <td className="px-4 py-3 text-muted-foreground">{emp.bidangBagian}</td>
                        <td className="px-4 py-3 text-muted-foreground">{emp.jabatan}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
