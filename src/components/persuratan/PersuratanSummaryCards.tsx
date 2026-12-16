import { Files, Inbox, Send, AlertCircle, type LucideIcon } from 'lucide-react'
import { SummaryChip, type SummaryChipTone } from '@/components/ui/summary-chip'
import type { DataSourceStatus } from '@/types/persuratan'

interface SummaryCardItem {
  label: string
  value: number
  icon: LucideIcon
  hint: string
  tone: SummaryChipTone
  valueClassName?: string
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
      tone: 'primary',
    },
    {
      label: 'Naskah Masuk',
      value: masuk,
      icon: Inbox,
      hint: 'Naskah dinas diterima',
      tone: 'success',
    },
    {
      label: 'Naskah Keluar',
      value: keluar,
      icon: Send,
      hint: 'Naskah diterbitkan',
      tone: 'cyan',
    },
    {
      label: 'Data Belum Lengkap',
      value: tidakLengkap,
      icon: AlertCircle,
      hint: tidakLengkap > 0 ? 'Perlu dilengkapi' : 'Semua data lengkap',
      tone: 'amber',
      valueClassName: tidakLengkap > 0 ? 'text-amber' : undefined,
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
      {cards.map((card) => (
        <SummaryChip
          key={card.label}
          icon={card.icon}
          label={card.label}
          value={isConnected ? card.value : '-'}
          tone={card.tone}
          hint={isConnected ? card.hint : 'Sumber belum terhubung'}
          valueClassName={card.valueClassName}
        />
      ))}
    </div>
  )
}
