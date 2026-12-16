import { Network, Briefcase, Users, UserCheck, AlertTriangle } from 'lucide-react'
import { SummaryChip } from '@/components/ui/summary-chip'
import type { FormasiStatus, PetaJabatanSummary, PetaJabatanTab } from '@/types/petaJabatan'

interface PetaJabatanSummaryCardsProps {
  summary: PetaJabatanSummary
  filledCount: number
  unfulfilledCount: number
  activeTab: PetaJabatanTab
  onSelectTab: (tab: PetaJabatanTab, nextStatus?: FormasiStatus | '') => void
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
        tone="cyan"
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
