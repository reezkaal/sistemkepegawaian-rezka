import { useState } from 'react'
import { Users, UserCheck, UserX, ShieldCheck, Briefcase, HelpCircle, Building2, RotateCw, AlertCircle, X } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import EmployeeFilters from '@/components/employee/EmployeeFilters'
import EmployeeTable from '@/components/employee/EmployeeTable'
import EmployeePagination from '@/components/employee/EmployeePagination'
import { useEmployeeList } from '@/hooks/useEmployeeList'
import { cn } from '@/lib/utils'

function SummaryChip({
  icon: Icon,
  label,
  value,
  tone,
  active,
  onClick,
}: {
  icon: typeof Users
  label: string
  value: number
  tone: 'violet' | 'primary' | 'success' | 'muted' | 'amber'
  active?: boolean
  onClick?: () => void
}) {
  const toneStyles = {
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
  }[tone]

  const content = (
    <>
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${toneStyles.icon}`}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="min-w-0 text-left">
        <p className="text-lg font-bold leading-none tabular-nums text-foreground">
          {value.toLocaleString('id-ID')}
        </p>
        <p className="mt-1 truncate text-xs text-muted-foreground">{label}</p>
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
          'flex items-center gap-3 rounded-xl border bg-card px-4 py-3 shadow-card transition-all cursor-pointer hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card-hover',
          toneStyles.border,
          active ? 'border-primary ring-2 ring-primary/25' : 'border-border/90',
        )}
      >
        {content}
      </button>
    )
  }

  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-xl border border-border/90 bg-card px-4 py-3 shadow-card',
        toneStyles.border,
      )}
    >
      {content}
    </div>
  )
}

interface EmployeesProps {
  source?: 'pusat' | 'upt'
}

export default function Employees({ source = 'pusat' }: EmployeesProps) {
  const isUpt = source === 'upt'
  const [namaQuery, setNamaQuery] = useState('')
  const [nipQuery, setNipQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [satkerFilter, setSatkerFilter] = useState('')
  const [bidangFilter, setBidangFilter] = useState('')
  const [aktifFilter, setAktifFilter] = useState('')

  const {
    isLoading,
    error,
    refreshError,
    clearRefreshError,
    lastUpdated,
    refetch,
    pageItems,
    totalResults,
    satkerOptions,
    bidangOptions,
    statusOptions,
    page,
    totalPages,
    setPage,
    summary,
    namaSortDirection,
    onToggleNamaSort,
  } = useEmployeeList(
    namaQuery,
    nipQuery,
    satkerFilter,
    bidangFilter,
    statusFilter,
    aktifFilter as '' | 'aktif' | 'tidak_aktif',
    source,
  )

  // Format jam pembaruan terakhir (HH:mm:ss WIB)
  const formattedLastUpdated = lastUpdated
    ? new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(lastUpdated)
    : null

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isUpt ? 'Pegawai UPT' : 'Pegawai PPSDMPU'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isUpt
              ? 'Direktori pegawai Unit Pelaksana Teknis (UPT) di lingkungan PPSDMPU.'
              : 'Data pegawai kantor pusat PPSDMPU berdasarkan Daftar Urut Kepangkatan (DUK).'}
          </p>
        </div>

        {/* Action Toolbar Header */}
        <div className="flex items-center gap-3 self-start sm:self-center">
          {isLoading ? (
            <span className="hidden text-xs text-muted-foreground/80 sm:inline-block">
              Memperbarui data...
            </span>
          ) : formattedLastUpdated ? (
            <span className="hidden text-xs text-muted-foreground/80 sm:inline-block">
              Terakhir diperbarui: <span className="font-medium text-foreground">{formattedLastUpdated}</span>
            </span>
          ) : null}

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isLoading}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground shadow-sm transition-all hover:bg-secondary hover:text-foreground active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Refresh data pegawai"
          >
            <RotateCw className={cn('h-3.5 w-3.5 text-muted-foreground', isLoading && 'animate-spin')} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Error alert saat refresh gagal */}
      {refreshError && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{refreshError}</span>
          </div>
          <button
            type="button"
            onClick={clearRefreshError}
            className="rounded p-1 text-destructive/70 transition-colors hover:bg-destructive/20 hover:text-destructive"
            aria-label="Tutup notifikasi error"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Summary strip */}
      {isUpt ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <SummaryChip icon={Users} label="Total Pegawai UPT" value={summary.total} tone="violet" />
          <SummaryChip icon={Building2} label="Satker UPT" value={satkerOptions.length} tone="primary" />
          <SummaryChip icon={ShieldCheck} label="Pegawai PNS" value={summary.totalPNS} tone="primary" />
          <SummaryChip icon={Briefcase} label="Pegawai PPPK" value={summary.totalPPPK} tone="success" />
          <SummaryChip
            icon={HelpCircle}
            label="CPNS / Lainnya"
            value={summary.totalOS}
            tone="amber"
            active={statusFilter === 'LAINNYA'}
            onClick={() => setStatusFilter((prev) => (prev === 'LAINNYA' ? '' : 'LAINNYA'))}
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <SummaryChip icon={Users} label="Total Pegawai" value={summary.total} tone="violet" />
          <SummaryChip
            icon={UserCheck}
            label="Pegawai Aktif"
            value={summary.totalAktif}
            tone="success"
            active={aktifFilter === 'aktif'}
            onClick={() => setAktifFilter((prev) => (prev === 'aktif' ? '' : 'aktif'))}
          />
          <SummaryChip
            icon={UserX}
            label="Tidak Aktif"
            value={summary.totalTidakAktif}
            tone="muted"
            active={aktifFilter === 'tidak_aktif'}
            onClick={() => setAktifFilter((prev) => (prev === 'tidak_aktif' ? '' : 'tidak_aktif'))}
          />
          <SummaryChip icon={ShieldCheck} label="Pegawai PNS" value={summary.totalPNS} tone="primary" />
          <SummaryChip icon={Briefcase} label="Pegawai PPPK" value={summary.totalPPPK} tone="success" />
          <SummaryChip
            icon={HelpCircle}
            label="Pegawai OS"
            value={summary.totalOS}
            tone="amber"
            active={statusFilter === 'OS'}
            onClick={() => setStatusFilter((prev) => (prev === 'OS' ? '' : 'OS'))}
          />
        </div>
      )}

      <Card>
        <CardContent className="p-4 sm:p-5">
          <EmployeeFilters
            namaQuery={namaQuery}
            onNamaQueryChange={setNamaQuery}
            nipQuery={nipQuery}
            onNipQueryChange={setNipQuery}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            statusOptions={statusOptions}
            satkerFilter={satkerFilter}
            onSatkerFilterChange={setSatkerFilter}
            satkerOptions={satkerOptions}
            bidangFilter={bidangFilter}
            onBidangFilterChange={setBidangFilter}
            bidangOptions={bidangOptions}
            aktifFilter={aktifFilter}
            onAktifFilterChange={setAktifFilter}
          />
        </CardContent>
      </Card>

      <Card className="overflow-hidden p-0">
        <EmployeeTable
          items={pageItems}
          isLoading={isLoading}
          error={error}
          namaSortDirection={namaSortDirection}
          onToggleNamaSort={onToggleNamaSort}
        />
        <EmployeePagination
          page={page}
          totalPages={totalPages}
          totalResults={totalResults}
          onPageChange={setPage}
        />
      </Card>
    </div>
  )
}
