import { Filter, X } from 'lucide-react'

interface FilterHeaderProps {
  activeCount: number
  onReset: () => void
  title?: string
}

/**
 * Header bar tonal standar untuk kartu Filter & Pencarian di seluruh halaman.
 * Menggunakan margin negatif seimbang dengan padding CardContent (`p-4 sm:p-5`)
 * agar menyatu rapi hingga tepi kartu.
 */
export function FilterHeader({
  activeCount,
  onReset,
  title = 'Filter & Pencarian',
}: FilterHeaderProps) {
  return (
    <div className="-mx-4 -mt-4 mb-4 flex flex-wrap items-center justify-between gap-2 rounded-t-xl border-b border-border/70 bg-muted/40 px-4 py-2.5 dark:bg-muted/25 sm:-mx-5 sm:-mt-5 sm:px-5">
      <div className="flex items-center gap-2">
        <span
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/12 text-primary ring-1 ring-primary/15"
          aria-hidden="true"
        >
          <Filter className="h-3.5 w-3.5" />
        </span>
        <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
          {title}
        </span>
        {activeCount > 0 && (
          <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold tabular-nums text-primary">
            {activeCount} aktif
          </span>
        )}
      </div>

      {activeCount > 0 && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-3 w-3" aria-hidden="true" />
          <span>Reset Filter</span>
        </button>
      )}
    </div>
  )
}
