import type { LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

type StatTone = 'primary' | 'success' | 'warning' | 'cyan' | 'violet' | 'orange' | 'amber'

interface StatCardProps {
  label: string
  value: number
  icon: LucideIcon
  tone?: StatTone
  /** `bold` = gradasi solid pekat + teks putih (dipakai KPI utama Dashboard). */
  variant?: 'tonal' | 'bold'
  /** Teks kecil opsional di bawah angka, mis. "dari 9 pegawai". */
  hint?: string
}

// Varian tonal: kartu pastel cerah + ikon solid + watermark.
const TONE_STYLES: Record<StatTone, { icon: string; card: string; watermark: string; orb: string }> = {
  primary: {
    icon: 'bg-primary text-primary-foreground shadow-sm ring-2 ring-primary/25',
    card: 'border-primary/25 bg-gradient-to-br from-primary/[0.17] via-primary/[0.09] to-cyan/[0.06] dark:border-primary/35 dark:from-primary/[0.26] dark:via-primary/[0.14] dark:to-card',
    watermark: 'text-primary/[0.11] dark:text-primary/[0.16]',
    orb: 'bg-primary/25',
  },
  success: {
    icon: 'bg-success text-success-foreground shadow-sm ring-2 ring-success/25',
    card: 'border-success/25 bg-gradient-to-br from-success/[0.17] via-success/[0.09] to-teal/[0.06] dark:border-success/35 dark:from-success/[0.26] dark:via-success/[0.14] dark:to-card',
    watermark: 'text-success/[0.11] dark:text-success/[0.16]',
    orb: 'bg-success/25',
  },
  warning: {
    icon: 'bg-warning text-warning-foreground shadow-sm ring-2 ring-warning/25',
    card: 'border-warning/25 bg-gradient-to-br from-warning/[0.15] via-warning/[0.08] to-amber/[0.05] dark:border-warning/35 dark:from-warning/[0.26] dark:via-warning/[0.14] dark:to-card',
    watermark: 'text-warning/[0.11] dark:text-warning/[0.16]',
    orb: 'bg-warning/25',
  },
  cyan: {
    icon: 'bg-cyan text-cyan-foreground shadow-sm ring-2 ring-cyan/25',
    card: 'border-cyan/25 bg-gradient-to-br from-cyan/[0.17] via-cyan/[0.09] to-primary/[0.06] dark:border-cyan/35 dark:from-cyan/[0.26] dark:via-cyan/[0.14] dark:to-card',
    watermark: 'text-cyan/[0.11] dark:text-cyan/[0.16]',
    orb: 'bg-cyan/25',
  },
  violet: {
    icon: 'bg-violet text-violet-foreground shadow-sm ring-2 ring-violet/25',
    card: 'border-violet/25 bg-gradient-to-br from-violet/[0.17] via-violet/[0.09] to-indigo/[0.06] dark:border-violet/35 dark:from-violet/[0.26] dark:via-violet/[0.14] dark:to-card',
    watermark: 'text-violet/[0.11] dark:text-violet/[0.16]',
    orb: 'bg-violet/25',
  },
  orange: {
    icon: 'bg-orange text-orange-foreground shadow-sm ring-2 ring-orange/25',
    card: 'border-orange/25 bg-gradient-to-br from-orange/[0.16] via-orange/[0.08] to-amber/[0.05] dark:border-orange/35 dark:from-orange/[0.26] dark:via-orange/[0.14] dark:to-card',
    watermark: 'text-orange/[0.11] dark:text-orange/[0.16]',
    orb: 'bg-orange/25',
  },
  amber: {
    icon: 'bg-amber text-amber-foreground shadow-sm ring-2 ring-amber/25',
    card: 'border-amber/25 bg-gradient-to-br from-amber/[0.15] via-amber/[0.08] to-orange/[0.05] dark:border-amber/35 dark:from-amber/[0.26] dark:via-amber/[0.14] dark:to-card',
    watermark: 'text-amber/[0.11] dark:text-amber/[0.16]',
    orb: 'bg-amber/25',
  },
}

// Varian bold: gradasi solid pekat (kontras teks putih >= 4.5:1) untuk KPI utama.
const BOLD_GRADIENTS: Record<StatTone, string> = {
  primary: 'from-[#1D42B3] via-[#2A4EC1] to-[#3F6AE8]',
  success: 'from-[#047857] via-[#0A8466] to-[#0F766E]',
  warning: 'from-[#A14A06] via-[#B45309] to-[#C2410C]',
  cyan: 'from-[#0E7490] via-[#0F7FA0] to-[#0369A1]',
  violet: 'from-[#6D28D9] via-[#5B3FD9] to-[#4F46E5]',
  orange: 'from-[#C2410C] via-[#C2410C] to-[#B91C1C]',
  amber: 'from-[#A14A06] via-[#B45309] to-[#C2410C]',
}

export default function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'primary',
  variant = 'tonal',
  hint,
}: StatCardProps) {
  const isBold = variant === 'bold'
  const styles = TONE_STYLES[tone]

  return (
    <Card
      interactive
      className={cn(
        'group relative overflow-hidden rounded-2xl',
        isBold
          ? cn('border-white/15 bg-gradient-to-br text-white shadow-popover', BOLD_GRADIENTS[tone])
          : styles.card,
      )}
    >
      {/* Pendar sudut & ikon watermark besar */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-75 blur-2xl',
          isBold ? 'bg-white/30' : styles.orb,
        )}
      />
      <Icon
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -bottom-3 -right-2 h-24 w-24 -rotate-12 transition-transform duration-500 ease-soft group-hover:-rotate-6 group-hover:scale-110 motion-reduce:transition-none',
          isBold ? 'text-white/[0.16]' : styles.watermark,
        )}
      />

      <CardContent className="relative z-10 flex items-start justify-between gap-4 p-5 sm:p-5">
        <div className="min-w-0">
          <p
            className={cn(
              'truncate text-sm font-semibold',
              isBold ? 'text-white/90' : 'text-foreground/75',
            )}
          >
            {label}
          </p>
          <p
            className={cn(
              'mt-2 text-[1.85rem] font-bold leading-none tracking-tight tabular-nums',
              isBold ? 'text-white' : 'text-foreground',
            )}
          >
            {value.toLocaleString('id-ID')}
          </p>
          {hint && (
            <p
              className={cn(
                'mt-2 truncate text-xs font-medium',
                isBold ? 'text-white/85' : 'text-foreground/70',
              )}
            >
              {hint}
            </p>
          )}
        </div>
        <div
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 ease-soft group-hover:scale-105',
            isBold ? 'bg-white/20 text-white shadow-sm ring-1 ring-white/35 backdrop-blur-sm' : styles.icon,
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </CardContent>
    </Card>
  )
}

export function StatCardSkeleton() {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-4 p-5">
        <div className="flex-1 space-y-2.5">
          <div className="h-4 w-24 animate-pulse rounded bg-accent" />
          <div className="h-7 w-16 animate-pulse rounded bg-accent" />
        </div>
        <div className="h-11 w-11 shrink-0 animate-pulse rounded-xl bg-accent" aria-hidden="true" />
      </CardContent>
    </Card>
  )
}
