import { useState } from 'react'
import { Search } from 'lucide-react'
import { CompactFilterBar, type FilterChipItem } from '@/components/ui/compact-filter-bar'
import type { PersuratanFilter } from '@/types/persuratan'

interface Props {
  filter: PersuratanFilter
  onChange: (f: PersuratanFilter) => void
  onReset: () => void
  kelompokOptions: string[]
  jenisOptions: string[]
  typeOptions: string[]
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

export default function PersuratanFilters({
  filter,
  onChange,
  onReset,
  kelompokOptions,
  jenisOptions,
  typeOptions,
}: Props) {
  const [isExpanded, setIsExpanded] = useState(false)

  function set(key: keyof PersuratanFilter, value: string) {
    onChange({ ...filter, [key]: value })
  }

  const activeFilterCount = Object.values(filter).filter(Boolean).length
  const advancedCount = [
    filter.searchKonseptor,
    filter.kelompokNaskah,
    filter.jenisNaskah,
    filter.typeNaskah,
    filter.tanggalMulai,
    filter.tanggalSelesai,
  ].filter(Boolean).length

  const activeChips: FilterChipItem[] = [
    ...(filter.searchKonseptor
      ? [{ key: 'konseptor', label: `Konseptor: ${filter.searchKonseptor}`, onClear: () => set('searchKonseptor', '') }]
      : []),
    ...(filter.kelompokNaskah
      ? [{ key: 'kelompok', label: `Kelompok: ${filter.kelompokNaskah}`, onClear: () => set('kelompokNaskah', '') }]
      : []),
    ...(filter.jenisNaskah
      ? [{ key: 'jenis', label: `Jenis: ${filter.jenisNaskah}`, onClear: () => set('jenisNaskah', '') }]
      : []),
    ...(filter.typeNaskah
      ? [{ key: 'type', label: `Type: ${filter.typeNaskah}`, onClear: () => set('typeNaskah', '') }]
      : []),
    ...(filter.tanggalMulai
      ? [{ key: 'mulai', label: `Dari: ${filter.tanggalMulai}`, onClear: () => set('tanggalMulai', '') }]
      : []),
    ...(filter.tanggalSelesai
      ? [{ key: 'selesai', label: `Sampai: ${filter.tanggalSelesai}`, onClear: () => set('tanggalSelesai', '') }]
      : []),
  ]

  return (
    <CompactFilterBar
      totalActiveCount={activeFilterCount}
      advancedCount={advancedCount}
      isExpanded={isExpanded}
      onToggleExpand={() => setIsExpanded((prev) => !prev)}
      onReset={onReset}
      activeChips={activeChips}
      primary={
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/50"
            aria-hidden="true"
          />
          <input
            id="f-uraian"
            aria-label="Cari perihal atau uraian naskah"
            type="search"
            placeholder="Cari perihal, nomor, atau uraian naskah..."
            value={filter.searchUraian}
            onChange={(e) => set('searchUraian', e.target.value)}
            className={`${inputCls} pl-8`}
          />
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="f-konseptor" className={labelCls}>
            Konseptor / OPR
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/50"
              aria-hidden="true"
            />
            <input
              id="f-konseptor"
              type="search"
              placeholder="Cari konseptor/unit..."
              value={filter.searchKonseptor}
              onChange={(e) => set('searchKonseptor', e.target.value)}
              className={`${inputCls} pl-8`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="f-kelompok" className={labelCls}>
            Kelompok Naskah
          </label>
          <select
            id="f-kelompok"
            value={filter.kelompokNaskah}
            onChange={(e) => set('kelompokNaskah', e.target.value)}
            className={selectCls}
          >
            <option value="">Semua Kelompok</option>
            {kelompokOptions.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="f-jenis" className={labelCls}>
            Jenis Naskah
          </label>
          <select
            id="f-jenis"
            value={filter.jenisNaskah}
            onChange={(e) => set('jenisNaskah', e.target.value)}
            className={selectCls}
          >
            <option value="">Semua Jenis Naskah</option>
            {jenisOptions.map((j) => (
              <option key={j} value={j}>
                {j}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="f-type" className={labelCls}>
            Type Naskah
          </label>
          <select
            id="f-type"
            value={filter.typeNaskah}
            onChange={(e) => set('typeNaskah', e.target.value)}
            className={selectCls}
          >
            <option value="">Semua Type</option>
            {typeOptions.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="f-tgl-mulai" className={labelCls}>
            Tanggal Dari
          </label>
          <input
            id="f-tgl-mulai"
            type="date"
            value={filter.tanggalMulai}
            onChange={(e) => set('tanggalMulai', e.target.value)}
            className={inputCls}
          />
        </div>

        <div>
          <label htmlFor="f-tgl-selesai" className={labelCls}>
            Tanggal Sampai
          </label>
          <input
            id="f-tgl-selesai"
            type="date"
            value={filter.tanggalSelesai}
            onChange={(e) => set('tanggalSelesai', e.target.value)}
            className={inputCls}
          />
        </div>
      </div>
    </CompactFilterBar>
  )
}
