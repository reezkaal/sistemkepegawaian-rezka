import { useState } from 'react'
import { Search } from 'lucide-react'
import { CompactFilterBar, type FilterChipItem } from '@/components/ui/compact-filter-bar'

interface PetaJabatanFilterCardProps {
  searchQuery: string
  onSearchQueryChange: (v: string) => void
  searchLabel: string
  searchPlaceholder: string
  tahun: number
  onTahunChange: (v: number) => void
  availableYears: number[]
  unitFilter: string
  onUnitFilterChange: (v: string) => void
  unitOptions: string[]
  jenisFilter: string
  onJenisFilterChange: (v: string) => void
  jenisOptions: string[]
  statusFilter: string
  onStatusFilterChange: (v: string) => void
  statusOptions: Array<{ value: string; label: string }>
  statusAllLabel: string
  onReset: () => void
}

// Kelas input mengikuti EmployeeFilters agar tampilan sama dengan menu Pegawai.
const inputCls =
  'h-9 w-full rounded-lg border border-input bg-background/70 px-3 text-sm text-foreground ' +
  'placeholder:text-muted-foreground/50 hover:border-border hover:bg-background ' +
  'focus:border-primary/50 focus:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ' +
  'transition-colors duration-200'

const selectCls =
  'h-9 w-full rounded-lg border border-input bg-background/70 px-2.5 text-sm text-foreground ' +
  'hover:border-border hover:bg-background focus:border-primary/50 focus:bg-background ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ' +
  'transition-colors duration-200 cursor-pointer'

const labelCls = 'mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground'

export default function PetaJabatanFilterCard({
  searchQuery,
  onSearchQueryChange,
  searchLabel,
  searchPlaceholder,
  tahun,
  onTahunChange,
  availableYears,
  unitFilter,
  onUnitFilterChange,
  unitOptions,
  jenisFilter,
  onJenisFilterChange,
  jenisOptions,
  statusFilter,
  onStatusFilterChange,
  statusOptions,
  statusAllLabel,
  onReset,
}: PetaJabatanFilterCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  const activeCount = [searchQuery, unitFilter, jenisFilter, statusFilter].filter(Boolean).length
  const advancedCount = [unitFilter, jenisFilter, statusFilter].filter(Boolean).length
  const statusLabel = statusOptions.find((opt) => opt.value === statusFilter)?.label ?? statusFilter

  const activeChips: FilterChipItem[] = [
    ...(unitFilter
      ? [{ key: 'unit', label: `Unit: ${unitFilter}`, onClear: () => onUnitFilterChange('') }]
      : []),
    ...(jenisFilter
      ? [{ key: 'jenis', label: `Kelompok: ${jenisFilter}`, onClear: () => onJenisFilterChange('') }]
      : []),
    ...(statusFilter
      ? [{ key: 'status', label: `Kondisi: ${statusLabel}`, onClear: () => onStatusFilterChange('') }]
      : []),
  ]

  return (
    <CompactFilterBar
      totalActiveCount={activeCount}
      advancedCount={advancedCount}
      isExpanded={isExpanded}
      onToggleExpand={() => setIsExpanded((prev) => !prev)}
      onReset={onReset}
      activeChips={activeChips}
      primary={
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/50"
              aria-hidden="true"
            />
            <input
              id="pj-filter-cari"
              aria-label={searchLabel}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder={searchPlaceholder}
              className={`${inputCls} pl-8`}
            />
          </div>

          <select
            id="pj-filter-tahun"
            aria-label="Tahun formasi"
            value={tahun}
            onChange={(e) => onTahunChange(Number(e.target.value))}
            className={`${selectCls} sm:w-28 sm:shrink-0`}
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="pj-filter-unit" className={labelCls}>
            Unit Kerja
          </label>
          <select
            id="pj-filter-unit"
            value={unitFilter}
            onChange={(e) => onUnitFilterChange(e.target.value)}
            className={selectCls}
          >
            <option value="">Semua Unit</option>
            {unitOptions.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="pj-filter-jenis" className={labelCls}>
            Kelompok
          </label>
          <select
            id="pj-filter-jenis"
            value={jenisFilter}
            onChange={(e) => onJenisFilterChange(e.target.value)}
            className={selectCls}
          >
            <option value="">Semua Kelompok</option>
            {jenisOptions.map((j) => (
              <option key={j} value={j}>
                {j}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="pj-filter-status" className={labelCls}>
            Kondisi
          </label>
          <select
            id="pj-filter-status"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className={selectCls}
          >
            <option value="">{statusAllLabel}</option>
            {statusOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </CompactFilterBar>
  )
}
