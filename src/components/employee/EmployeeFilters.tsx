import { useState } from 'react'
import { Search } from 'lucide-react'
import { CompactFilterBar, type FilterChipItem } from '@/components/ui/compact-filter-bar'

interface EmployeeFiltersProps {
  namaQuery: string
  onNamaQueryChange: (value: string) => void
  nipQuery: string
  onNipQueryChange: (value: string) => void
  statusFilter: string
  onStatusFilterChange: (value: string) => void
  statusOptions: string[]
  satkerFilter: string
  onSatkerFilterChange: (value: string) => void
  satkerOptions: string[]
  bidangFilter: string
  onBidangFilterChange: (value: string) => void
  bidangOptions: string[]
  aktifFilter: string
  onAktifFilterChange: (value: string) => void
}

const inputCls =
  'h-9 w-full rounded-lg border border-input bg-background/70 px-3 text-sm text-foreground ' +
  'placeholder:text-muted-foreground/50 hover:border-border hover:bg-background ' +
  'focus:border-primary/50 focus:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ' +
  'transition-all duration-200'

const selectCls =
  'h-9 w-full rounded-lg border border-input bg-background/70 px-3 text-sm text-foreground ' +
  'hover:border-border hover:bg-background focus:border-primary/50 focus:bg-background ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ' +
  'transition-all duration-200 cursor-pointer'

const labelCls = 'mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground'

export default function EmployeeFilters({
  namaQuery,
  onNamaQueryChange,
  nipQuery,
  onNipQueryChange,
  statusFilter,
  onStatusFilterChange,
  statusOptions,
  satkerFilter,
  onSatkerFilterChange,
  satkerOptions,
  bidangFilter,
  onBidangFilterChange,
  bidangOptions,
  aktifFilter,
  onAktifFilterChange,
}: EmployeeFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  const activeFilters = [namaQuery, nipQuery, statusFilter, satkerFilter, bidangFilter, aktifFilter].filter(Boolean)
  const activeCount = activeFilters.length
  const advancedCount = [statusFilter, aktifFilter, satkerFilter, bidangFilter].filter(Boolean).length

  const activeChips: FilterChipItem[] = [
    ...(statusFilter
      ? [{ key: 'status', label: `Status: ${statusFilter === 'LAINNYA' ? 'CPNS / Lainnya' : statusFilter}`, onClear: () => onStatusFilterChange('') }]
      : []),
    ...(aktifFilter
      ? [{ key: 'aktif', label: `Keaktifan: ${aktifFilter === 'aktif' ? 'Aktif' : 'Tidak Aktif'}`, onClear: () => onAktifFilterChange('') }]
      : []),
    ...(satkerFilter
      ? [{ key: 'satker', label: `Satker: ${satkerFilter}`, onClear: () => onSatkerFilterChange('') }]
      : []),
    ...(bidangFilter
      ? [{ key: 'bidang', label: `Bidang: ${bidangFilter}`, onClear: () => onBidangFilterChange('') }]
      : []),
  ]

  function handleReset() {
    onNamaQueryChange('')
    onNipQueryChange('')
    onStatusFilterChange('')
    onSatkerFilterChange('')
    onBidangFilterChange('')
    onAktifFilterChange('')
  }

  return (
    <CompactFilterBar
      totalActiveCount={activeCount}
      advancedCount={advancedCount}
      isExpanded={isExpanded}
      onToggleExpand={() => setIsExpanded((prev) => !prev)}
      onReset={handleReset}
      activeChips={activeChips}
      primary={
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/50"
              aria-hidden="true"
            />
            <input
              id="filter-nama"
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
              id="filter-nip"
              aria-label="Cari berdasarkan NIP"
              type="search"
              value={nipQuery}
              onChange={(e) => onNipQueryChange(e.target.value)}
              placeholder="Cari NIP..."
              className={`${inputCls} pl-8`}
            />
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="filter-status" className={labelCls}>
            Status Kepegawaian
          </label>
          <select
            id="filter-status"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className={selectCls}
          >
            <option value="">Semua Status</option>
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status === 'LAINNYA' ? 'CPNS / Lainnya' : status}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-aktif" className={labelCls}>
            Status Aktif
          </label>
          <select
            id="filter-aktif"
            value={aktifFilter}
            onChange={(e) => onAktifFilterChange(e.target.value)}
            className={selectCls}
          >
            <option value="">Semua</option>
            <option value="aktif">Aktif</option>
            <option value="tidak_aktif">Tidak Aktif</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-satker" className={labelCls}>
            Satker
          </label>
          <select
            id="filter-satker"
            value={satkerFilter}
            onChange={(e) => onSatkerFilterChange(e.target.value)}
            className={selectCls}
          >
            <option value="">Semua Satker</option>
            {satkerOptions.map((satker) => (
              <option key={satker} value={satker}>
                {satker}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-bidang" className={labelCls}>
            Bidang / Bagian
          </label>
          <select
            id="filter-bidang"
            value={bidangFilter}
            onChange={(e) => onBidangFilterChange(e.target.value)}
            className={selectCls}
          >
            <option value="">Semua Bidang/Bagian</option>
            {bidangOptions.map((bidang) => (
              <option key={bidang} value={bidang}>
                {bidang}
              </option>
            ))}
          </select>
        </div>
      </div>
    </CompactFilterBar>
  )
}
