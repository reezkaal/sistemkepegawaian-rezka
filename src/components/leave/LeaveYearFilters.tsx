/**
 * Filter untuk halaman /cuti (Rekap & Nilai Cuti Tahunan).
 * Diselaraskan dengan EmployeeFilters, PersuratanFilters, dan PetaJabatanFilterCard.
 */

import { Search } from 'lucide-react'
import { CompactFilterBar } from '@/components/ui/compact-filter-bar'
import { TAHUN_OPTIONS } from '@/hooks/useLeaveTable'

interface LeaveYearFiltersProps {
  namaQuery: string
  onNamaQueryChange: (value: string) => void
  nipQuery: string
  onNipQueryChange: (value: string) => void
  tahunFilter: number
  defaultTahun: number
  onTahunFilterChange: (value: number) => void
  onReset: () => void
}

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

export default function LeaveYearFilters({
  namaQuery,
  onNamaQueryChange,
  nipQuery,
  onNipQueryChange,
  tahunFilter,
  defaultTahun,
  onTahunFilterChange,
  onReset,
}: LeaveYearFiltersProps) {
  const activeCount = [
    namaQuery.trim(),
    nipQuery.trim(),
    tahunFilter !== defaultTahun ? String(tahunFilter) : '',
  ].filter(Boolean).length

  return (
    <CompactFilterBar
      totalActiveCount={activeCount}
      onReset={onReset}
      primary={
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_1fr_116px]">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/50"
              aria-hidden="true"
            />
            <input
              id="cuti-filter-nama"
              aria-label="Cari berdasarkan nama"
              type="search"
              value={namaQuery}
              onChange={(e) => onNamaQueryChange(e.target.value)}
              placeholder="Cari nama pegawai..."
              className={`${inputCls} pl-8`}
            />
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/50"
              aria-hidden="true"
            />
            <input
              id="cuti-filter-nip"
              aria-label="Cari berdasarkan NIP"
              type="search"
              value={nipQuery}
              onChange={(e) => onNipQueryChange(e.target.value)}
              placeholder="Cari NIP..."
              className={`${inputCls} pl-8`}
            />
          </div>

          <select
            id="cuti-filter-tahun"
            aria-label="Tahun cuti"
            value={String(tahunFilter)}
            onChange={(e) => onTahunFilterChange(Number(e.target.value))}
            className={selectCls}
          >
            {TAHUN_OPTIONS.map((tahun) => (
              <option key={tahun} value={String(tahun)}>
                {tahun}
              </option>
            ))}
          </select>
        </div>
      }
    />
  )
}
