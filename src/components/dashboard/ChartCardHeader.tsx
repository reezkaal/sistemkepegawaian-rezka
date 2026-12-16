import type { LucideIcon } from 'lucide-react'
import { CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export type ChartHeaderTone =
  | 'primary'
  | 'cyan'
  | 'amber'
  | 'violet'
  | 'pink'
  | 'success'
  | 'teal'
  | 'indigo'

const TONE_MAP: Record<ChartHeaderTone, { icon: string; badge: string }> = {
  primary: {
    icon: 'bg-primary/12 text-primary ring-1 ring-primary/20',
    badge: 'bg-primary/10 text-primary',
  },
  cyan: {
    icon: 'bg-cyan/12 text-cyan ring-1 ring-cyan/20',
    badge: 'bg-cyan/10 text-cyan',
  },
  amber: {
    icon: 'bg-amber/12 text-amber ring-1 ring-amber/20',
    badge: 'bg-amber/10 text-amber',
  },
  violet: {
    icon: 'bg-violet/12 text-violet ring-1 ring-violet/20',
    badge: 'bg-violet/10 text-violet',
  },
  pink: {
    icon: 'bg-pink/12 text-pink ring-1 ring-pink/20',
    badge: 'bg-pink/10 text-pink',
  },
  success: {
    icon: 'bg-success/12 text-success ring-1 ring-success/20',
    badge: 'bg-success/10 text-success',
  },
  teal: {
    icon: 'bg-teal/12 text-teal ring-1 ring-teal/20',
    badge: 'bg-teal/10 text-teal',
  },
  indigo: {
    icon: 'bg-indigo/12 text-indigo ring-1 ring-indigo/20',
    badge: 'bg-indigo/10 text-indigo',
  },
}

interface ChartCardHeaderProps {
  icon: LucideIcon
  tone: ChartHeaderTone
  title: string
  description?: string
  badge?: string
}

/**
 * Header seragam untuk kartu grafik Dashboard dengan ikon berwarna ekspresif
 * dan pill ringkas di kanan atas.
 */
export function ChartCardHeader({
  icon: Icon,
  tone,
  title,
  description,
  badge,
}: ChartCardHeaderProps) {
  const styles = TONE_MAP[tone]
  return (
    <CardHeader className="pb-2">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <div
            className={cn(
              'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
              styles.icon,
            )}
            aria-hidden="true"
          >
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-sm font-semibold">{title}</CardTitle>
            {description && (
              <CardDescription className="mt-0.5 text-xs">{description}</CardDescription>
            )}
          </div>
        </div>
        {badge && (
          <span
            className={cn(
              'shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold tabular-nums',
              styles.badge,
            )}
          >
            {badge}
          </span>
        )}
      </div>
    </CardHeader>
  )
}
