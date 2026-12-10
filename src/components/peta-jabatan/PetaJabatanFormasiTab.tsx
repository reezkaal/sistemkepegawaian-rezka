import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Users, AlertCircle, ArrowRight, Info } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import EmployeePagination from '@/components/employee/EmployeePagination'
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
}

const STATUS_OPTIONS: Array<{ value: FormasiStatus; label: string }> = [
  { value: 'terpenuhi', label: 'Sudah pas (terpenuhi)' },
  { value: 'kurang', label: 'Masih kurang sebagian' },
  { value: 'surplus', label: 'Melebihi kebutuhan' },
  { value: 'kebutuhan_kosong', label: 'Tanpa kuota ABK (0/0)' },
]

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
}: PetaJabatanFormasiTabProps) {
  const [showZeroAbk, setShowZeroAbk] = useState(false)
  const [showUnmatched, setShowUnmatched] = useState(false)

  // Jika user memilih filter "Tanpa kuota ABK (0/0)", gabungkan juga baris ABK=0 yang belum terisi.
  const activeRows =
    statusFilter === 'kebutuhan_kosong' ? [...rows, ...zeroAbkEmptyRows] : rows
  const { page, totalPages, pageItems, setPage, resetPage } = usePagedRows(activeRows)
  const hasActiveFilter = Boolean(searchQuery.trim() || unitFilter || jenisFilter || statusFilter)

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4 sm:p-5">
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

      <Card className="overflow-hidden p-0">
        {/* Mode Kartu untuk layar HP (< 768px) */}
        <div className="md:hidden">
          {pageItems.length === 0 ? (
            <div className="flex flex-col items-center gap-2.5 px-4 py-10 text-center text-muted-foreground">
              <Users className="h-8 w-8" aria-hidden="true" />
              <p className="text-sm">Data jabatan tidak ditemukan pada {periodeLabel}.</p>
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
                      <Badge tone={st.tone} className="shrink-0">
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
          )}
        </div>

        {/* Mode Tabel untuk layar >= 768px */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[900px] border-collapse text-left text-sm">
            <thead>
              <tr className="whitespace-nowrap border-b border-border bg-muted/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="px-4 py-3">Jabatan</th>
                <th scope="col" className="px-4 py-3">Kelas</th>
                <th scope="col" className="px-4 py-3">Pemegang Jabatan</th>
                <th scope="col" className="px-4 py-3">Terisi / ABK</th>
                <th scope="col" className="px-4 py-3">Selisih</th>
                <th scope="col" className="px-4 py-3">Kondisi</th>
                <th scope="col" className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center">
                    <div className="flex flex-col items-center gap-2.5 text-muted-foreground">
                      <Users className="h-8 w-8" aria-hidden="true" />
                      <p className="text-sm">Data jabatan tidak ditemukan pada {periodeLabel}.</p>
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
                  const st = statusBadge(row.statusFormasi)
                  return (
                    <tr
                      key={row.id}
                      className="align-top transition-colors odd:bg-card even:bg-muted/40 hover:bg-primary-soft/50"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{row.jabatan}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{row.unitKerja}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatShortJenisJabatan(row.jenisJabatan)}
                        </p>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-muted-foreground">
                        {row.kelasJabatan ?? '-'}
                      </td>
                      <td className="max-w-sm px-4 py-3">
                        <InlinePemangkuList
                          row={row}
                          employeeTusiMap={employeeTusiMap}
                          onSelectJabatan={onSelectJabatan}
                        />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                        <span className="font-medium text-foreground">{row.bezettingTotal}</span>
                        <span className="text-muted-foreground"> / {row.kebutuhanTotal}</span>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          PNS {row.bezettingPns}, PPPK {row.bezettingPppk}
                        </p>
                      </td>
                      <td
                        className={cn(
                          'whitespace-nowrap px-4 py-3 tabular-nums',
                          selisihTextClass(row.selisihTotal),
                        )}
                      >
                        {formatSelisih(row.selisihTotal)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge tone={st.tone}>{st.label}</Badge>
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
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <EmployeePagination
          page={page}
          totalPages={totalPages}
          totalResults={activeRows.length}
          onPageChange={setPage}
          unitLabel="jabatan"
        />
      </Card>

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
