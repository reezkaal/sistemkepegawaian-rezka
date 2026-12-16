/**
 * Filter untuk halaman /cuti (Rekap & Nilai Cuti Tahunan).
 * Diselaraskan dengan EmployeeFilters, PersuratanFilters, dan PetaJabatanFilterCard.
 */

import { Search } from 'lucide-react'
import { FilterHeader } from '@/components/ui/filter-header'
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

const labelCls = 'mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground'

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
    <div className="space-y-4">
      <FilterHeader activeCount={activeCount} onReset={onReset} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="cuti-filter-nama" className={labelCls}>
            Cari Nama
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/50"
              aria-hidden="true"
            />
            <input
              id="cuti-filter-nama"
              type="search"
              value={namaQuery}
              onChange={(e) => onNamaQueryChange(e.target.value)}
              placeholder="Cari berdasarkan nama..."
              className={`${inputCls} pl-8`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="cuti-filter-nip" className={labelCls}>
            Cari NIP
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/50"
              aria-hidden="true"
            />
            <input
              id="cuti-filter-nip"
              type="search"
              value={nipQuery}
              onChange={(e) => onNipQueryChange(e.target.value)}
              placeholder="Cari berdasarkan NIP..."
              className={`${inputCls} pl-8`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="cuti-filter-tahun" className={labelCls}>
            Tahun
          </label>
          <select
            id="cuti-filter-tahun"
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
      </div>
    </div>
  )
}
