import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, Search, User } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { ChartCardHeader } from '@/components/dashboard/ChartCardHeader'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import LeaveUsageDetails from '@/components/leave/LeaveUsageDetails'
import { useEmployeeSearch } from '@/hooks/useEmployeeSearch'

function formatHari(value: number | undefined): string {
  return value === undefined ? '—' : `${value} hari`
}

export default function EmployeeQuickSearch() {
  const [query, setQuery] = useState('')
  const { results, isLoading, error } = useEmployeeSearch(query)
  const navigate = useNavigate()
  const keyword = query.trim()
  const currentYear = new Date().getFullYear()

  return (
    <Card className="overflow-hidden border-t-2 border-t-primary/60">
      <ChartCardHeader
        icon={Search}
        tone="primary"
        title="Pencarian Cepat Pegawai & Sisa Cuti"
        description={`Ketik nama atau NIP pegawai aktif PPSDMPU untuk melihat sisa cuti tahun ${currentYear}.`}
      />
      <CardContent className="space-y-3">
        <div className="relative">
          <label htmlFor="dashboard-employee-search" className="sr-only">
            Cari nama atau NIP pegawai PPSDMPU aktif
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="dashboard-employee-search"
            name="employeeSearch"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama atau NIP pegawai aktif..."
            className="pl-9"
          />
        </div>

        {keyword && isLoading && (
          <ul aria-label="Memuat hasil pencarian" className="space-y-2">
            {[1, 2].map((i) => (
              <li key={i} className="h-16 animate-pulse rounded-lg bg-accent" />
            ))}
          </ul>
        )}

        {keyword && !isLoading && error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        {keyword && !isLoading && !error && results.length === 0 && (
          <p className="text-sm text-muted-foreground">Pegawai tidak ditemukan.</p>
        )}

        {keyword && !isLoading && !error && results.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              Ditemukan {results.length} pegawai (sisa cuti tahun {currentYear}).
            </p>
            <ul className="max-h-[420px] divide-y divide-border overflow-y-auto overflow-x-hidden pr-1">
              {results.map((employee) => (
                <li
                  key={`${employee.nip || 'no-nip'}-${employee.nama}-${employee.satker}`}
                  className="rounded-lg px-2 py-3 transition-colors hover:bg-secondary/70"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft">
                        <User className="h-4 w-4 text-primary" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">{employee.nama}</p>
                        <p className="text-xs tabular-nums text-muted-foreground">
                          NIP: {employee.nip || '-'}
                          {employee.satker ? ` · ${employee.satker}` : ''}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="shrink-0"
                      onClick={() =>
                        navigate(
                          `/pegawai/${encodeURIComponent(employee.nip || '-')}?nama=${encodeURIComponent(employee.nama)}`,
                          { state: { from: '/dashboard' } },
                        )
                      }
                    >
                      Lihat Detail
                    </Button>
                  </div>

                  <div className="mt-2.5 pl-12">
                    {employee.leaveBalance ? (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <Badge
                            tone={employee.leaveBalance.total > 0 ? 'success' : 'muted'}
                            className="font-semibold tabular-nums"
                          >
                            <CalendarDays className="h-3 w-3" aria-hidden="true" />
                            Sisa Cuti {employee.leaveBalance.tahun}: {employee.leaveBalance.total} hari
                          </Badge>
                          <span className="inline-flex items-center rounded-md border border-border/70 bg-background/70 px-2 py-0.5 tabular-nums text-muted-foreground">
                            N-1 ({employee.leaveBalance.tahun - 1}):{' '}
                            <strong className="ml-1 font-semibold text-foreground">
                              {formatHari(employee.leaveBalance.nMinus1)}
                            </strong>
                          </span>
                          <span className="inline-flex items-center rounded-md border border-border/70 bg-background/70 px-2 py-0.5 tabular-nums text-muted-foreground">
                            N ({employee.leaveBalance.tahun}):{' '}
                            <strong className="ml-1 font-semibold text-foreground">
                              {formatHari(employee.leaveBalance.n)}
                            </strong>
                          </span>
                        </div>

                        <LeaveUsageDetails
                          jenisCutiDipakai={employee.leaveBalance.jenisCutiDipakai}
                          bulanCutiDipakai={employee.leaveBalance.bulanCutiDipakai}
                          compact
                        />
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Data sisa cuti tahun {currentYear} belum tersedia.
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
