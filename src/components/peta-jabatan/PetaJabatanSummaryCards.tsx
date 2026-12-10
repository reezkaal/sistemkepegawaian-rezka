import { Network, Briefcase, Users, UserCheck, AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { FormasiStatus, PetaJabatanSummary, PetaJabatanTab } from '@/types/petaJabatan'

interface PetaJabatanSummaryCardsProps {
  summary: PetaJabatanSummary
  filledCount: number
  unfulfilledCount: number
  activeTab: PetaJabatanTab
  onSelectTab: (tab: PetaJabatanTab, nextStatus?: FormasiStatus | '') => void
}

type ChipTone = 'violet' | 'primary' | 'success' | 'muted' | 'amber'

// Pola kartu ringkasan selaras dengan SummaryChip di halaman Pegawai,
// dioptimalkan agar label utuh tidak terpotong di layar HP 320px-375px maupun laptop 1024px.
const TONE_STYLES: Record<ChipTone, { icon: string; border: string }> = {
  violet: {
    icon: 'bg-violet/15 text-violet ring-1 ring-violet/20',
    border: 'border-t-2 border-t-violet/70',
  },
  primary: {
    icon: 'bg-primary/15 text-primary ring-1 ring-primary/20',
    border: 'border-t-2 border-t-primary/70',
  },
  success: {
    icon: 'bg-success/15 text-success ring-1 ring-success/20',
    border: 'border-t-2 border-t-success/70',
  },
  muted: {
    icon: 'bg-muted text-muted-foreground ring-1 ring-border',
    border: 'border-t-2 border-t-muted-foreground/40',
  },
  amber: {
    icon: 'bg-amber/15 text-amber ring-1 ring-amber/20',
    border: 'border-t-2 border-t-amber/70',
  },
}

function SummaryChip({
  icon: Icon,
  label,
  value,
  tone,
  active,
  onClick,
  className,
}: {
  icon: typeof Users
  label: string
  value: number
  tone: ChipTone
  active?: boolean
  onClick?: () => void
  className?: string
}) {
  const styles = TONE_STYLES[tone]
  const content = (
    <>
      <div
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9',
          styles.icon,
        )}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1 text-left">
        <p className="text-base font-bold leading-none tabular-nums text-foreground sm:text-lg">
          {value.toLocaleString('id-ID')}
        </p>
        <p className="mt-1 break-words text-[11px] leading-snug text-muted-foreground sm:text-xs">
          {label}
        </p>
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
          'flex min-h-14 cursor-pointer items-center gap-2.5 rounded-xl border bg-card px-3 py-2.5 shadow-card transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:gap-3 sm:px-4 sm:py-3',
          styles.border,
          active ? 'border-primary ring-2 ring-primary/25' : 'border-border/90',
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
        'flex min-h-14 items-center gap-2.5 rounded-xl border border-border/90 bg-card px-3 py-2.5 shadow-card sm:gap-3 sm:px-4 sm:py-3',
        styles.border,
        className,
      )}
    >
      {content}
    </div>
  )
}

export default function PetaJabatanSummaryCards({
  summary,
  filledCount,
  unfulfilledCount,
  activeTab,
  onSelectTab,
}: PetaJabatanSummaryCardsProps) {
  return (
    <section
      aria-label="Ringkasan peta jabatan"
      className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-5"
    >
      <SummaryChip
        icon={Network}
        label="Jabatan Aktif"
        value={summary.totalJabatanAktif}
        tone="violet"
      />
      <SummaryChip
        icon={Briefcase}
        label="Kebutuhan Ideal (ABK)"
        value={summary.totalKebutuhanAbk}
        tone="primary"
      />
      <SummaryChip
        icon={Users}
        label="Pegawai Saat Ini"
        value={summary.totalBezetting}
        tone="success"
      />
      <SummaryChip
        icon={UserCheck}
        label="Jabatan Terisi"
        value={filledCount}
        tone="success"
        active={activeTab === 'aktif'}
        onClick={() => onSelectTab('aktif', '')}
      />
      <SummaryChip
        icon={AlertTriangle}
        label="Butuh Pegawai"
        value={unfulfilledCount}
        tone="amber"
        active={activeTab === 'belum_terpenuhi'}
        onClick={() => onSelectTab('belum_terpenuhi', '')}
        className="col-span-2 sm:col-span-1"
      />
    </section>
  )
}
