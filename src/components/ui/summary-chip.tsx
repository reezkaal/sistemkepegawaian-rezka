import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export type SummaryChipTone =
  | 'violet'
  | 'primary'
  | 'success'
  | 'muted'
  | 'amber'
  | 'destructive'
  | 'cyan'

const TONE_STYLES: Record<
  SummaryChipTone,
  { icon: string; card: string; border: string; watermark: string }
> = {
  violet: {
    icon: 'bg-violet text-violet-foreground shadow-sm',
    card: 'bg-gradient-to-br from-violet/[0.24] via-violet/[0.12] to-card dark:from-violet/[0.24] dark:via-violet/[0.14] dark:to-card',
    border: 'border-violet/25 dark:border-violet/35',
    watermark: 'text-violet/[0.10] dark:text-violet/[0.15]',
  },
  primary: {
    icon: 'bg-primary text-primary-foreground shadow-sm',
    card: 'bg-gradient-to-br from-primary/[0.24] via-primary/[0.12] to-card dark:from-primary/[0.24] dark:via-primary/[0.14] dark:to-card',
    border: 'border-primary/25 dark:border-primary/35',
    watermark: 'text-primary/[0.10] dark:text-primary/[0.15]',
  },
  success: {
    icon: 'bg-success text-success-foreground shadow-sm',
    card: 'bg-gradient-to-br from-success/[0.24] via-success/[0.12] to-card dark:from-success/[0.24] dark:via-success/[0.14] dark:to-card',
    border: 'border-success/25 dark:border-success/35',
    watermark: 'text-success/[0.10] dark:text-success/[0.15]',
  },
  muted: {
    icon: 'bg-secondary text-foreground ring-1 ring-border shadow-sm',
    card: 'bg-gradient-to-br from-secondary/90 via-muted/60 to-card dark:from-secondary/80 dark:via-muted/40 dark:to-card',
    border: 'border-border',
    watermark: 'text-muted-foreground/[0.09]',
  },
  amber: {
    icon: 'bg-amber text-amber-foreground shadow-sm',
    card: 'bg-gradient-to-br from-amber/[0.22] via-amber/[0.11] to-card dark:from-amber/[0.24] dark:via-amber/[0.14] dark:to-card',
    border: 'border-amber/25 dark:border-amber/35',
    watermark: 'text-amber/[0.10] dark:text-amber/[0.15]',
  },
  destructive: {
    icon: 'bg-destructive text-destructive-foreground shadow-sm',
    card: 'bg-gradient-to-br from-destructive/[0.20] via-destructive/[0.10] to-card dark:from-destructive/[0.24] dark:via-destructive/[0.14] dark:to-card',
    border: 'border-destructive/25 dark:border-destructive/35',
    watermark: 'text-destructive/[0.10] dark:text-destructive/[0.15]',
  },
  cyan: {
    icon: 'bg-cyan text-cyan-foreground shadow-sm',
    card: 'bg-gradient-to-br from-cyan/[0.24] via-cyan/[0.12] to-card dark:from-cyan/[0.24] dark:via-cyan/[0.14] dark:to-card',
    border: 'border-cyan/25 dark:border-cyan/35',
    watermark: 'text-cyan/[0.10] dark:text-cyan/[0.15]',
  },
}

interface SummaryChipProps {
  icon: LucideIcon
  label: string
  value: number | string
  tone: SummaryChipTone
  hint?: string
  valueClassName?: string
  active?: boolean
  onClick?: () => void
  className?: string
}

/**
 * Kartu ringkasan KPI standar lintas menu SIMPEG PPSDMPU
 * (Pegawai, Persuratan, Peta Jabatan, dan Kelola Pengguna).
 */
export function SummaryChip({
  icon: Icon,
  label,
  value,
  tone,
  hint,
  valueClassName,
  active,
  onClick,
  className,
}: SummaryChipProps) {
  const styles = TONE_STYLES[tone]
  const formattedValue = typeof value === 'number' ? value.toLocaleString('id-ID') : value

  const content = (
    <>
      <Icon
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -bottom-2.5 -right-2 h-16 w-16 -rotate-12 transition-transform duration-300 ease-soft group-hover:scale-110 motion-reduce:transition-none',
          styles.watermark,
        )}
      />
      <div
        className={cn(
          'relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10',
          styles.icon,
        )}
      >
        <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
      </div>
      <div className="relative z-10 min-w-0 flex-1 text-left">
        <p
          className={cn(
            'text-base font-bold leading-none tabular-nums sm:text-lg',
            valueClassName ?? 'text-foreground',
          )}
        >
          {formattedValue}
        </p>
        <p className="mt-1 break-words text-[11px] font-medium leading-snug text-foreground/75 sm:text-xs">
          {label}
        </p>
        {hint && (
          <p className="mt-0.5 break-words text-[10px] leading-snug text-foreground/65">
            {hint}
          </p>
        )}
      </div>
    </>
  )

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={cn(
          'group relative flex min-h-14 cursor-pointer items-center gap-2.5 overflow-hidden rounded-2xl border px-3 py-2.5 shadow-card transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:gap-3 sm:px-4 sm:py-3',
          styles.card,
          active ? 'border-primary ring-2 ring-primary/35 shadow-card-hover' : styles.border,
          className,
        )}
      >
        {content}
      </button>
    )
  }

  return (
    <div
      className={cn(
        'group relative flex min-h-14 items-center gap-2.5 overflow-hidden rounded-2xl border px-3 py-2.5 shadow-card sm:gap-3 sm:px-4 sm:py-3',
        styles.card,
        styles.border,
        className,
      )}
    >
      {content}
    </div>
  )
}
