import type { ReactNode } from 'react'
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface FilterChipItem {
  key: string
  label: string
  onClear: () => void
}

interface CompactFilterBarProps {
  /** Kontrol utama yang selalu terlihat di baris pertama (kolom cari + select utama jika ada). */
  primary: ReactNode
  /** Jumlah filter lanjutan yang sedang aktif (untuk badge tombol Filter). */
  advancedCount?: number
  /** Total seluruh filter/pencarian aktif (untuk memunculkan tombol Reset). */
  totalActiveCount: number
  onReset: () => void
  isExpanded?: boolean
  onToggleExpand?: () => void
  /** Chip ringkas yang tampil saat panel lanjutan ditutup tetapi ada filter aktif. */
  activeChips?: FilterChipItem[]
  /** Panel filter lanjutan yang dapat dilipat. */
  children?: ReactNode
}

/**
 * Toolbar filter & pencarian ringkas:
 * - Baris pencarian utama selalu tampil (1 baris ramping).
 * - Filter dropdown lanjutan dilipat di balik tombol `Filter` agar tabel langsung terlihat.
 */
export function CompactFilterBar({
  primary,
  advancedCount = 0,
  totalActiveCount,
  onReset,
  isExpanded = false,
  onToggleExpand,
  activeChips = [],
  children,
}: CompactFilterBarProps) {
  const hasCollapsible = Boolean(children && onToggleExpand)

  return (
    <div>
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1">{primary}</div>

        {(hasCollapsible || totalActiveCount > 0) && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {hasCollapsible && (
              <button
                type="button"
                onClick={onToggleExpand}
                aria-expanded={isExpanded}
                className={cn(
                  'inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isExpanded || advancedCount > 0
                    ? 'border-primary/35 bg-primary-soft/60 text-primary hover:bg-primary-soft'
                    : 'border-border bg-background/70 text-foreground hover:bg-secondary',
                )}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Filter</span>
                {advancedCount > 0 && (
                  <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums text-primary-foreground">
                    {advancedCount}
                  </span>
                )}
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 transition-transform duration-200',
                    isExpanded && 'rotate-180',
                  )}
                  aria-hidden="true"
                />
              </button>
            )}

            {totalActiveCount > 0 && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        )}
      </div>

      {!isExpanded && activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-2.5">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onClear}
              className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary-soft/75 px-2.5 py-0.5 text-[11px] font-medium text-primary transition-colors hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
              title="Klik untuk hapus filter ini"
            >
              <span>{chip.label}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      {isExpanded && children && (
        <div className="mt-3 border-t border-border/60 pt-3">{children}</div>
      )}
    </div>
  )
}
