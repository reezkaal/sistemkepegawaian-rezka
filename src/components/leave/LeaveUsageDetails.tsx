import type { LeaveMonthUsage, LeaveTypeUsage } from '@/types/leave'

export function LeaveTypeChips({
  items,
  emptyLabel = 'Belum ada cuti terpakai',
}: {
  items: LeaveTypeUsage[] | undefined
  emptyLabel?: string
}) {
  if (!items || items.length === 0) {
    return <span className="text-muted-foreground">{emptyLabel}</span>
  }
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((item) => (
        <span
          key={item.kode}
          className="inline-flex items-center rounded-md border border-border/70 bg-background/70 px-2 py-0.5 tabular-nums text-foreground"
        >
          {item.jenis}: <strong className="ml-1 font-semibold">{item.hari} hr</strong>
        </span>
      ))}
    </div>
  )
}

export function LeaveMonthChips({
  items,
  emptyLabel = '—',
}: {
  items: LeaveMonthUsage[] | undefined
  emptyLabel?: string
}) {
  if (!items || items.length === 0) {
    return <span className="text-muted-foreground">{emptyLabel}</span>
  }
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((item) => (
        <span
          key={item.bulan}
          className="inline-flex items-center rounded-md border border-primary/25 bg-primary/5 px-2 py-0.5 tabular-nums text-foreground"
        >
          {item.bulan} ({item.hari} hr)
        </span>
      ))}
    </div>
  )
}

interface LeaveUsageDetailsProps {
  jenisCutiDipakai?: LeaveTypeUsage[]
  bulanCutiDipakai?: LeaveMonthUsage[]
  compact?: boolean
}

/**
 * Menampilkan ringkasan jenis cuti yang dipakai dan bulan cuti terpakai
 * dari sheet REKAP CUTI secara seragam di Dashboard, Detail Pegawai, dan /cuti.
 */
export default function LeaveUsageDetails({
  jenisCutiDipakai,
  bulanCutiDipakai,
  compact = false,
}: LeaveUsageDetailsProps) {
  if (jenisCutiDipakai === undefined && bulanCutiDipakai === undefined) {
    return null
  }

  return (
    <div className={compact ? 'space-y-1.5 text-xs' : 'space-y-2.5 text-xs'}>
      {jenisCutiDipakai !== undefined && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-medium text-muted-foreground">Jenis dipakai:</span>
          <LeaveTypeChips items={jenisCutiDipakai} />
        </div>
      )}

      {bulanCutiDipakai !== undefined && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-medium text-muted-foreground">Bulan cuti:</span>
          <LeaveMonthChips items={bulanCutiDipakai} />
        </div>
      )}
    </div>
  )
}
