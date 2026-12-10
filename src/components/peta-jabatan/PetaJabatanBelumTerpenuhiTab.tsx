import { useMemo } from 'react'
import { AlertTriangle, ArrowRight, Info } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import EmployeePagination from '@/components/employee/EmployeePagination'
import PetaJabatanFilterCard from '@/components/peta-jabatan/PetaJabatanFilterCard'
import { usePagedRows } from '@/components/peta-jabatan/petaJabatanUtils'
import { cn } from '@/lib/utils'
import { formatShortJenisJabatan } from '@/services/petaJabatan'
import type { FormasiStatus, ResolvedJabatanRow } from '@/types/petaJabatan'

interface PetaJabatanBelumTerpenuhiTabProps {
  rows: ResolvedJabatanRow[]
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
}

const STATUS_OPTIONS: Array<{ value: FormasiStatus; label: string }> = [
  { value: 'lowong_total', label: 'Belum ada orang (0 terisi)' },
  { value: 'kurang', label: 'Masih kurang sebagian' },
]

function minusCell(val: number): string {
  return val < 0 ? String(val) : '0'
}

export default function PetaJabatanBelumTerpenuhiTab({
  rows,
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
}: PetaJabatanBelumTerpenuhiTabProps) {
  const { page, totalPages, pageItems, setPage, resetPage } = usePagedRows(rows)
  const hasActiveFilter = Boolean(searchQuery.trim() || unitFilter || jenisFilter || statusFilter)

  const stats = useMemo(() => {
    const totalMinus = rows.reduce((s, r) => s + Math.min(0, r.selisihTotal), 0)
    const kurangPns = rows.reduce((s, r) => s + Math.min(0, r.selisihPns), 0)
    const kurangPppk = rows.reduce((s, r) => s + Math.min(0, r.selisihPppk), 0)
    return { totalMinus, kurangPns, kurangPppk }
  }, [rows])

  return (
    <div className="space-y-4">
      <div className="flex gap-2.5 rounded-xl border border-border/80 bg-primary-soft/40 p-3.5">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          Pada {periodeLabel}, total kekurangan pegawai{' '}
          <span className="font-semibold tabular-nums text-destructive">{Math.abs(stats.totalMinus)}</span>{' '}
          orang (PNS{' '}
          <span className="font-semibold tabular-nums text-foreground">{Math.abs(stats.kurangPns)}</span>
          , PPPK{' '}
          <span className="font-semibold tabular-nums text-foreground">{Math.abs(stats.kurangPppk)}</span>
          ) pada {rows.length} jabatan aktif.
        </p>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-5">
          <PetaJabatanFilterCard
            searchQuery={searchQuery}
            onSearchQueryChange={(v) => {
              onSearchQueryChange(v)
              resetPage()
            }}
            searchLabel="Cari Jabatan"
            searchPlaceholder="Cari nama jabatan yang kurang..."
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
            statusAllLabel="Semua Kekurangan"
            onReset={() => {
              onResetFilters()
              resetPage()
            }}
          />
        </CardContent>
      </Card>

      <Card className="overflow-hidden p-0">
        {/* Mode Kartu untuk layar HP (< 768px) */}
        <div className="md:hidden">
          {pageItems.length === 0 ? (
            <div className="flex flex-col items-center gap-2.5 px-4 py-10 text-center text-muted-foreground">
              <AlertTriangle className="h-8 w-8" aria-hidden="true" />
              <p className="text-sm">Tidak ada jabatan yang kurang pegawai.</p>
              {hasActiveFilter && (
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
              )}
            </div>
          ) : (
            <div className="divide-y divide-border">
              {pageItems.map((row) => {
                const isLowong = row.statusFormasi === 'lowong_total'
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
                      <Badge tone={isLowong ? 'destructive' : 'warning'} className="shrink-0">
                        {isLowong ? 'Belum ada orang' : 'Masih kurang'}
                      </Badge>
                    </div>

                    <p className="text-xs tabular-nums text-muted-foreground">
                      Kebutuhan{' '}
                      <span className="font-medium text-foreground">{row.kebutuhanTotal}</span>, saat ini{' '}
                      <span className="font-medium text-foreground">{row.bezettingTotal}</span>, kurang{' '}
                      <span className="font-semibold text-destructive">{Math.abs(row.selisihTotal)}</span>{' '}
                      (PNS {Math.abs(Math.min(0, row.selisihPns))}, PPPK{' '}
                      {Math.abs(Math.min(0, row.selisihPppk))})
                    </p>

                    <div className="flex justify-end pt-0.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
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
          )}
        </div>

          {/* Mode Tabel untuk layar >= 768px */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="whitespace-nowrap border-b border-border bg-muted/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="px-4 py-3">Jabatan</th>
                <th scope="col" className="px-2.5 py-3 text-center">Kls</th>
                <th scope="col" className="px-3 py-3">Kondisi</th>
                <th scope="col" className="px-2.5 py-3 text-right">ABK</th>
                <th scope="col" className="px-2.5 py-3 text-right">Terisi</th>
                <th scope="col" className="px-2.5 py-3 text-right">Kurang PNS</th>
                <th scope="col" className="px-2.5 py-3 text-right">Kurang PPPK</th>
                <th scope="col" className="px-2.5 py-3 text-right">Total Kurang</th>
                <th scope="col" className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border tabular-nums">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center">
                    <div className="flex flex-col items-center gap-2.5 text-muted-foreground">
                      <AlertTriangle className="h-8 w-8" aria-hidden="true" />
                      <p className="text-sm">Tidak ada jabatan yang kurang pegawai.</p>
                      {hasActiveFilter && (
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
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                pageItems.map((row) => {
                  const isLowong = row.statusFormasi === 'lowong_total'
                  return (
                    <tr
                      key={row.id}
                      className="transition-colors odd:bg-card even:bg-muted/40 hover:bg-primary-soft/50"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{row.jabatan}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{row.unitKerja}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatShortJenisJabatan(row.jenisJabatan)}
                        </p>
                      </td>
                      <td className="px-2.5 py-3 text-center text-muted-foreground">
                        {row.kelasJabatan ?? '-'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <Badge tone={isLowong ? 'destructive' : 'warning'}>
                          {isLowong ? 'Belum ada orang' : 'Masih kurang'}
                        </Badge>
                      </td>
                      <td className="px-2.5 py-3 text-right font-medium text-foreground">
                        {row.kebutuhanTotal}
                      </td>
                      <td className="px-2.5 py-3 text-right text-muted-foreground">
                        {row.bezettingTotal}
                      </td>
                      <td
                        className={cn(
                          'px-2.5 py-3 text-right font-semibold',
                          row.selisihPns < 0 ? 'text-destructive' : 'text-muted-foreground',
                        )}
                      >
                        {minusCell(row.selisihPns)}
                      </td>
                      <td
                        className={cn(
                          'px-2.5 py-3 text-right font-semibold',
                          row.selisihPppk < 0 ? 'text-destructive' : 'text-muted-foreground',
                        )}
                      >
                        {minusCell(row.selisihPppk)}
                      </td>
                      <td className="px-2.5 py-3 text-right font-bold text-destructive">
                        {row.selisihTotal}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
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

        <EmployeePagination
          page={page}
          totalPages={totalPages}
          totalResults={rows.length}
          onPageChange={setPage}
          unitLabel="jabatan"
        />
      </Card>
    </div>
  )
}
