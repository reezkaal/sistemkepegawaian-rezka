import { Search, Filter, X } from 'lucide-react'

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
  'h-9 w-full rounded-lg border border-input bg-background/70 px-3 text-sm text-foreground ' +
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
  const activeCount = [searchQuery, unitFilter, jenisFilter, statusFilter].filter(Boolean).length

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-primary" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
            Filter &amp; Pencarian
          </span>
          {activeCount > 0 && (
            <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-primary">
              {activeCount} aktif
            </span>
          )}
        </div>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            <span>Reset Filter</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pj-filter-cari" className={labelCls}>
            {searchLabel}
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/50"
              aria-hidden="true"
            />
            <input
              id="pj-filter-cari"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder={searchPlaceholder}
              className={`${inputCls} pl-8`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="pj-filter-tahun" className={labelCls}>
            Tahun
          </label>
          <select
            id="pj-filter-tahun"
            value={tahun}
            onChange={(e) => onTahunChange(Number(e.target.value))}
            className={selectCls}
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
            Kelompok Jabatan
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
    </div>
  )
}
