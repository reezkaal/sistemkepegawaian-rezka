import { Network, Briefcase, Users, UserCheck, AlertTriangle } from 'lucide-react'
import { SummaryChip } from '@/components/ui/summary-chip'
import type { FormasiStatus, PetaJabatanSummary, PetaJabatanTab } from '@/types/petaJabatan'

interface PetaJabatanSummaryCardsProps {
  summary: PetaJabatanSummary | null
  filledCount: number | null
  unfulfilledCount: number | null
  activeTab: PetaJabatanTab
  onSelectTab: (tab: PetaJabatanTab, nextStatus?: FormasiStatus | '') => void
  isLoading?: boolean
}

export default function PetaJabatanSummaryCards({
  summary,
  filledCount,
  unfulfilledCount,
  activeTab,
  onSelectTab,
  isLoading = false,
}: PetaJabatanSummaryCardsProps) {
  const ready = Boolean(summary) && !isLoading

  return (
    <section
      aria-label="Ringkasan peta jabatan"
      className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-5"
    >
      <SummaryChip
        icon={Network}
        label="Jabatan Aktif"
        value={ready && summary ? summary.totalJabatanAktif : '-'}
        tone="violet"
      />
      <SummaryChip
        icon={Briefcase}
        label="Kebutuhan Ideal (ABK)"
        value={ready && summary ? summary.totalKebutuhanAbk : '-'}
        tone="primary"
      />
      <SummaryChip
        icon={Users}
        label="Pegawai Saat Ini"
        value={ready && summary ? summary.totalBezetting : '-'}
        tone="cyan"
      />
      <SummaryChip
        icon={UserCheck}
        label="Jabatan Terisi"
        value={ready && filledCount !== null ? filledCount : '-'}
        tone="success"
        active={ready && activeTab === 'aktif'}
        onClick={ready ? () => onSelectTab('aktif', '') : undefined}
      />
      <SummaryChip
        icon={AlertTriangle}
        label="Butuh Pegawai"
        value={ready && unfulfilledCount !== null ? unfulfilledCount : '-'}
        tone="amber"
        active={ready && activeTab === 'belum_terpenuhi'}
        onClick={ready ? () => onSelectTab('belum_terpenuhi', '') : undefined}
        className="col-span-2 sm:col-span-1"
      />
    </section>
  )
}
