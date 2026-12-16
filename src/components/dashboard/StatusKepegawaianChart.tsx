/**
 * Donut Chart — Distribusi Status Kepegawaian (PNS / PPPK / Belum Terisi).
 * "(Belum Terisi)" = field status kosong di spreadsheet, BUKAN pegawai nonaktif.
 * Warna mengikuti badge Status Kepegawaian di tabel Pegawai (lihat
 * `statusTone` di EmployeeTable.tsx) & KPI card Dashboard (StatCard tone):
 *   PNS  = biru   (primary)
 *   PPPK = hijau  (success/emerald)
 *   Belum Terisi = abu-abu (muted)
 *
 * Legend dipisah keluar dari PieChart agar cy="50%" benar-benar di tengah SVG
 * sehingga label "Total" di tengah donut posisinya tepat.
 */

import { UserCheck } from 'lucide-react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { Card, CardContent } from '@/components/ui/card'
import { ChartCardHeader } from '@/components/dashboard/ChartCardHeader'
import type { StatusKepegawaianStat } from '@/types/dashboard'

const STATUS_COLORS: Record<string, { fill: string; dot: string }> = {
  'PNS': { fill: 'url(#statusGradPns)', dot: 'hsl(var(--primary))' },
  'PPPK': { fill: 'url(#statusGradPppk)', dot: 'hsl(var(--success))' },
  'CPNS': { fill: 'hsl(var(--cyan))', dot: 'hsl(var(--cyan))' },
  'PPPK PARUH WAKTU': { fill: 'hsl(var(--violet))', dot: 'hsl(var(--violet))' },
  'Tanpa Status': { fill: 'url(#statusGradOs)', dot: 'hsl(var(--chart-gold))' },
  '(Belum Terisi)': { fill: 'url(#statusGradOs)', dot: 'hsl(var(--chart-gold))' },
}
const FALLBACK_COLORS = [
  { fill: 'hsl(var(--cyan))', dot: 'hsl(var(--cyan))' },
  { fill: 'hsl(var(--chart-coral))', dot: 'hsl(var(--chart-coral))' },
]

function getColor(status: string, index: number) {
  return STATUS_COLORS[status] ?? FALLBACK_COLORS[index % FALLBACK_COLORS.length]
}

function displayLabel(status: string) {
  return status === 'Tanpa Status' || status === '(Belum Terisi)'
    ? 'OS (Outsourcing)'
    : status
}

interface Props {
  data: StatusKepegawaianStat[]
  isLoading: boolean
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{ name: string; value: number; payload: StatusKepegawaianStat }>
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null
  const item = payload[0].payload
  const isBelumTerisi = item.status === 'Tanpa Status' || item.status === '(Belum Terisi)'
  return (
    <div
      style={{
        background: 'hsl(var(--card))',
        border: '1px solid hsl(var(--border))',
        borderRadius: 10,
        padding: '10px 14px',
        fontSize: 13,
        maxWidth: 220,
        boxShadow: '0 12px 32px -8px rgb(15 23 42 / 0.14), 0 4px 12px -4px rgb(15 23 42 / 0.08)',
      }}
    >
      <p style={{ fontWeight: 600, color: 'hsl(var(--foreground))' }}>{displayLabel(item.status)}</p>
      <p style={{ color: 'hsl(var(--muted-foreground))', marginTop: 2 }}>
        {item.jumlah} pegawai ({item.persentase}%)
      </p>
      {isBelumTerisi && (
        <p style={{ color: 'hsl(var(--muted-foreground))', marginTop: 6, fontSize: 11, lineHeight: 1.4 }}>
          Pegawai non-PNS/PPPK (Outsourcing).
        </p>
      )}
    </div>
  )
}

function ChartSkeleton() {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="h-40 w-40 animate-pulse rounded-full bg-accent" />
      <div className="flex gap-4">
        <div className="h-3 w-20 animate-pulse rounded bg-accent" />
        <div className="h-3 w-16 animate-pulse rounded bg-accent" />
        <div className="h-3 w-24 animate-pulse rounded bg-accent" />
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex h-48 items-center justify-center">
      <p className="text-sm text-muted-foreground">Belum ada data status kepegawaian.</p>
    </div>
  )
}

export default function StatusKepegawaianChart({ data, isLoading }: Props) {
  const total = data.reduce((s, d) => s + d.jumlah, 0)

  return (
    <Card className="flex h-full flex-col overflow-hidden border-t-2 border-t-primary/60">
      <ChartCardHeader
        icon={UserCheck}
        tone="primary"
        title="Status Kepegawaian"
        description="Jumlah pegawai per status kepegawaian"
        badge={!isLoading && data.length > 0 ? `${data.length} status` : undefined}
      />
      <CardContent className="flex flex-1 flex-col justify-center">
        {isLoading ? (
          <ChartSkeleton />
        ) : data.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4">
            <div className="relative h-[196px] w-[196px] shrink-0">
              {/* Label Total di tengah donut */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-2xl font-bold tabular-nums text-foreground">{total}</p>
                <p className="text-xs text-muted-foreground">Total</p>
              </div>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                  <defs>
                    <linearGradient id="statusGradPns" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={1} />
                      <stop offset="100%" stopColor="hsl(var(--cyan))" stopOpacity={0.9} />
                    </linearGradient>
                    <linearGradient id="statusGradPppk" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--success))" stopOpacity={1} />
                      <stop offset="100%" stopColor="hsl(var(--cyan))" stopOpacity={0.88} />
                    </linearGradient>
                    <linearGradient id="statusGradOs" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--chart-gold))" stopOpacity={1} />
                      <stop offset="100%" stopColor="hsl(var(--chart-coral))" stopOpacity={0.88} />
                    </linearGradient>
                  </defs>
                  <Pie
                    data={data}
                    dataKey="jumlah"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={84}
                    paddingAngle={4}
                    cornerRadius={6}
                    strokeWidth={0}
                    isAnimationActive={true}
                    animationDuration={700}
                    animationEasing="ease-out"
                  >
                    {data.map((d, index) => (
                      <Cell key={d.status} fill={getColor(d.status, index).fill} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Stat legend cards */}
            <div
              className={`grid w-full shrink-0 gap-2.5 ${
                data.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
              }`}
            >
              {data.map((d, index) => (
                <div
                  key={d.status}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/50 px-3 py-2 dark:bg-background/35"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: getColor(d.status, index).dot }}
                    />
                    <span className="truncate text-xs font-medium text-foreground">
                      {displayLabel(d.status)}
                    </span>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <span className="text-xs font-bold text-foreground">{d.jumlah}</span>
                    <span className="ml-1 text-[11px] text-muted-foreground">
                      ({d.persentase}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
