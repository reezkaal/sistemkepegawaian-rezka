import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Briefcase, AlertCircle } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { ChartCardHeader } from '@/components/dashboard/ChartCardHeader'
import { getPetaJabatanData, resolvePetaJabatanView } from '@/services/petaJabatan'
import { cn } from '@/lib/utils'
import { BULAN_OPTIONS, type ResolvedJabatanRow } from '@/types/petaJabatan'

const UNIT_ORDER = ['Pimpinan', 'Bagian Umum', 'Bidang Pendidikan', 'Bidang Pelatihan']

const BAR_GRADIENTS = [
  'linear-gradient(90deg, hsl(var(--violet)), hsl(var(--indigo)))',
  'linear-gradient(90deg, hsl(var(--indigo)), hsl(var(--primary)))',
  'linear-gradient(90deg, hsl(var(--primary)), hsl(var(--cyan)))',
  'linear-gradient(90deg, hsl(var(--violet) / 0.85), hsl(var(--pink)))',
]

interface TooltipState {
  row: ResolvedJabatanRow
  x: number
  y: number
}

const TOOLTIP_STYLE: React.CSSProperties = {
  position: 'fixed',
  background: 'hsl(var(--card))',
  border: '1px solid hsl(var(--border))',
  borderRadius: 10,
  padding: '10px 14px',
  fontSize: 12,
  pointerEvents: 'none',
  zIndex: 50,
  boxShadow: '0 12px 32px -8px rgb(15 23 42 / 0.14), 0 4px 12px -4px rgb(15 23 42 / 0.08)',
  maxWidth: 280,
}

function ChartSkeleton() {
  return (
    <div className="space-y-3 py-1">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
          <div className="h-4 w-48 shrink-0 animate-pulse rounded bg-accent sm:w-64" />
          <div className="h-6 flex-1 animate-pulse rounded-md bg-accent" />
          <div className="hidden h-4 w-16 shrink-0 animate-pulse rounded bg-accent sm:block" />
        </div>
      ))}
    </div>
  )
}

export default function ActivePositionsChart() {
  const [rows, setRows] = useState<ResolvedJabatanRow[]>([])
  const [periodeLabel, setPeriodeLabel] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedUnit, setSelectedUnit] = useState<string>('ALL')
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setError(null)

    getPetaJabatanData()
      .then((dataset) => {
        if (!active) return
        const resolved = resolvePetaJabatanView(
          dataset,
          dataset.currentYear,
          dataset.currentMonth,
          'duk',
        )
        const bulanName =
          BULAN_OPTIONS.find((b) => b.value === dataset.currentMonth)?.label ??
          `Bulan ${dataset.currentMonth}`
        setPeriodeLabel(`${bulanName} ${dataset.currentYear}`)
        setRows(resolved.rows)
      })
      .catch((err: unknown) => {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Gagal memuat data jabatan aktif.')
      })
      .finally(() => {
        if (!active) return
        setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const filledRows = useMemo(
    () => rows.filter((r) => r.bezettingTotal > 0),
    [rows],
  )

  const { unitOptions, unitCounts } = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const r of filledRows) {
      counts[r.unitKerja] = (counts[r.unitKerja] ?? 0) + 1
    }
    const ordered = UNIT_ORDER.filter((u) => (counts[u] ?? 0) > 0)
    for (const u of Object.keys(counts)) {
      if (!ordered.includes(u)) ordered.push(u)
    }
    return { unitOptions: ordered, unitCounts: counts }
  }, [filledRows])

  const displayedRows = useMemo(() => {
    return filledRows
      .filter((r) => selectedUnit === 'ALL' || r.unitKerja === selectedUnit)
      .sort((a, b) => {
        if (b.bezettingTotal !== a.bezettingTotal) return b.bezettingTotal - a.bezettingTotal
        if (b.kebutuhanTotal !== a.kebutuhanTotal) return b.kebutuhanTotal - a.kebutuhanTotal
        return a.jabatan.localeCompare(b.jabatan, 'id')
      })
  }, [filledRows, selectedUnit])

  const maxVal = useMemo(
    () => displayedRows.reduce((m, r) => Math.max(m, r.bezettingTotal), 1),
    [displayedRows],
  )

  return (
    <Card className="overflow-hidden border-t-2 border-t-violet/60">
      <ChartCardHeader
        icon={Briefcase}
        tone="violet"
        title="Sebaran Jabatan Terisi di Kantor"
        description={
          periodeLabel
            ? `Jabatan aktif PPSDMPU yang sedang terisi periode ${periodeLabel} (non-UPT)`
            : 'Jabatan aktif yang sedang terisi di lingkungan PPSDMPU'
        }
        badge={
          !isLoading && filledRows.length > 0
            ? selectedUnit === 'ALL'
              ? `${filledRows.length} jabatan`
              : `${displayedRows.length} / ${filledRows.length} jabatan`
            : undefined
        }
      />

      <CardContent className="space-y-4 pt-2">
        {!isLoading && !error && filledRows.length > 0 && (
          <div className="flex flex-col gap-2.5 border-b border-border/60 pb-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Filter Unit Kerja */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter unit kerja jabatan">
              <button
                type="button"
                onClick={() => setSelectedUnit('ALL')}
                aria-pressed={selectedUnit === 'ALL'}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  selectedUnit === 'ALL'
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'bg-muted/65 text-muted-foreground hover:bg-secondary hover:text-foreground',
                )}
              >
                Semua Unit ({filledRows.length})
              </button>
              {unitOptions.map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => setSelectedUnit(unit)}
                  aria-pressed={selectedUnit === unit}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    selectedUnit === unit
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted/65 text-muted-foreground hover:bg-secondary hover:text-foreground',
                  )}
                >
                  {unit} ({unitCounts[unit] ?? 0})
                </button>
              ))}
            </div>

            <Link
              to="/peta-jabatan"
              className="inline-flex w-fit items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary-soft"
            >
              <span>Lihat Peta Jabatan</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}

        {isLoading ? (
          <ChartSkeleton />
        ) : error ? (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-xs text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : displayedRows.length === 0 ? (
          <div className="flex h-24 items-center justify-center">
            <p className="text-sm text-muted-foreground">
              Tidak ada jabatan aktif untuk filter ini.
            </p>
          </div>
        ) : (
          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
            {displayedRows.map((row, index) => {
              const widthPct = Math.max(4, (row.bezettingTotal / maxVal) * 100)

              return (
                <div
                  key={row.id}
                  onMouseEnter={(e) =>
                    setTooltip({ row, x: e.clientX + 12, y: e.clientY - 10 })
                  }
                  onMouseMove={(e) =>
                    setTooltip((prev) =>
                      prev ? { ...prev, x: e.clientX + 12, y: e.clientY - 10 } : null,
                    )
                  }
                  onMouseLeave={() => setTooltip(null)}
                  className="flex flex-col gap-1.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-accent/45 sm:flex-row sm:items-center sm:gap-3"
                >
                  <div className="min-w-0 sm:w-64 sm:shrink-0 md:w-80">
                    <p title={row.jabatan} className="truncate text-xs font-medium text-foreground">
                      {row.jabatan}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {row.unitKerja}
                      {row.kelasJabatan !== null ? ` · Kelas ${row.kelasJabatan}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-1 items-center gap-2.5">
                    <div className="h-5 flex-1 overflow-hidden rounded-md bg-accent/80">
                      <div
                        className="h-full rounded-md transition-all duration-700 ease-out"
                        style={{
                          width: `${widthPct}%`,
                          background: BAR_GRADIENTS[index % BAR_GRADIENTS.length],
                        }}
                      />
                    </div>
                    <span className="w-20 shrink-0 text-right text-xs font-semibold tabular-nums text-foreground">
                      {row.bezettingTotal}
                      <span className="ml-0.5 font-normal text-muted-foreground">
                        {row.kebutuhanTotal > 0 ? `/ ${row.kebutuhanTotal} ABK` : 'org'}
                      </span>
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>

      {tooltip && (
        <div className="hidden md:block" style={{ ...TOOLTIP_STYLE, left: tooltip.x, top: tooltip.y }}>
          <p className="font-semibold text-foreground">{tooltip.row.jabatan}</p>
          <p className="mt-0.5 text-muted-foreground">
            {tooltip.row.unitKerja}
            {tooltip.row.kelasJabatan !== null ? ` · Kelas ${tooltip.row.kelasJabatan}` : ''}
          </p>
          <p className="mt-1.5 tabular-nums text-foreground">
            Pegawai saat ini: <strong>{tooltip.row.bezettingTotal}</strong>{' '}
            <span className="text-muted-foreground">
              (PNS {tooltip.row.bezettingPns}, PPPK {tooltip.row.bezettingPppk})
            </span>
          </p>
          <p className="tabular-nums text-muted-foreground">
            Kebutuhan ideal (ABK): <strong className="text-foreground">{tooltip.row.kebutuhanTotal}</strong>
          </p>
        </div>
      )}
    </Card>
  )
}
