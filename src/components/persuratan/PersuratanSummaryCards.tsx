import { Files, Inbox, Send, AlertCircle, type LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { DataSourceStatus } from '@/types/persuratan'

interface SummaryCardItem {
  label: string
  value: number
  icon: LucideIcon
  hint: string
  iconTone: string
  cardTone: string
  valueColor?: string
}

interface Props {
  total: number
  masuk: number
  keluar: number
  tidakLengkap: number
  dataSourceStatus: DataSourceStatus
}

export default function PersuratanSummaryCards({
  total,
  masuk,
  keluar,
  tidakLengkap,
  dataSourceStatus,
}: Props) {
  const isConnected = dataSourceStatus === 'connected'

  const cards: SummaryCardItem[] = [
    {
      label: 'Total Naskah',
      value: total,
      icon: Files,
      hint: 'Seluruh naskah tercatat',
      iconTone: 'bg-primary/15 text-primary ring-1 ring-primary/20',
      cardTone: 'border-t-[3px] border-t-primary bg-gradient-to-br from-primary/[0.06] via-card to-card',
    },
    {
      label: 'Naskah Masuk',
      value: masuk,
      icon: Inbox,
      hint: 'Naskah dinas diterima',
      iconTone: 'bg-success/15 text-success ring-1 ring-success/20',
      cardTone: 'border-t-[3px] border-t-success bg-gradient-to-br from-success/[0.06] via-card to-card',
    },
    {
      label: 'Naskah Keluar',
      value: keluar,
      icon: Send,
      hint: 'Naskah diterbitkan',
      iconTone: 'bg-cyan/15 text-cyan ring-1 ring-cyan/20',
      cardTone: 'border-t-[3px] border-t-cyan bg-gradient-to-br from-cyan/[0.06] via-card to-card',
    },
    {
      label: 'Data Belum Lengkap',
      value: tidakLengkap,
      icon: AlertCircle,
      hint: tidakLengkap > 0 ? 'Perlu dilengkapi' : 'Semua data lengkap',
      iconTone: 'bg-amber/15 text-amber ring-1 ring-amber/25',
      cardTone: 'border-t-[3px] border-t-amber bg-gradient-to-br from-amber/[0.07] via-card to-card',
      valueColor: tidakLengkap > 0 ? 'text-amber' : undefined,
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <Card key={card.label} interactive className={cn('group relative overflow-hidden', card.cardTone)}>
            <CardContent className="flex items-start justify-between gap-3 p-4 sm:p-5">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {card.label}
                </p>
                <p
                  className={cn(
                    'mt-2 text-2xl font-bold leading-none tracking-tight tabular-nums sm:text-[1.75rem]',
                    card.valueColor ?? 'text-foreground',
                  )}
                >
                  {isConnected ? card.value.toLocaleString('id-ID') : '-'}
                </p>
                <p className="mt-2 truncate text-xs text-muted-foreground/80">
                  {isConnected ? card.hint : 'Sumber belum terhubung'}
                </p>
              </div>

              <div
                className={cn(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 ease-soft group-hover:scale-105 sm:h-11 sm:w-11',
                  card.iconTone,
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
