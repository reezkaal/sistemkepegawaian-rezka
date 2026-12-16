/**
 * Horizontal Bar Chart — Reusable untuk Satker & Bidang/Bagian.
 *
 * Menggunakan full-width track bar (konsisten dengan UsiaChart) agar tidak
 * menyisakan ruang kosong berlebih di kiri/kanan pada kategori dengan nama
 * pendek seperti "UMUM" atau "PELATIHAN".
 */

import { useState } from 'react'
import { Building2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { ChartCardHeader } from '@/components/dashboard/ChartCardHeader'

interface DataItem {
  label: string
  jumlah: number
}

interface HorizontalBarChartProps {
  title: string
  description?: string
  data: DataItem[]
  isLoading: boolean
  barColor?: string
  /** Dipertahankan untuk kompatibilitas pemanggil */
  height?: number
  mutedLabels?: string[]
  /** Lebar label kategori di layar >= sm agar nama panjang (mis. Satker) tidak terpotong */
  wideLabels?: boolean
}

const RANK_GRADIENTS = [
  'linear-gradient(90deg, hsl(var(--teal)), hsl(var(--cyan)))',
  'linear-gradient(90deg, hsl(var(--cyan)), hsl(var(--primary)))',
  'linear-gradient(90deg, hsl(var(--teal)), hsl(var(--success)))',
  'linear-gradient(90deg, hsl(var(--primary) / 0.9), hsl(var(--cyan) / 0.85))',
]

interface TooltipState {
  label: string
  jumlah: number
  pct: number
  x: number
  y: number
}

const TOOLTIP_STYLE: React.CSSProperties = {
  position: 'fixed',
  background: 'hsl(var(--card))',
  border: '1px solid hsl(var(--border))',
  borderRadius: 10,
  padding: '10px 14px',
  fontSize: 13,
  pointerEvents: 'none',
  zIndex: 50,
  boxShadow: '0 12px 32px -8px rgb(15 23 42 / 0.14), 0 4px 12px -4px rgb(15 23 42 / 0.08)',
  minWidth: 150,
}

function SkeletonRows({ count }: { count: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="h-4 w-24 shrink-0 animate-pulse rounded bg-accent" />
          <div className="h-6 flex-1 animate-pulse rounded-md bg-accent" />
          <div className="h-4 w-14 shrink-0 animate-pulse rounded bg-accent" />
        </div>
      ))}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex h-24 items-center justify-center">
      <p className="text-sm text-muted-foreground">Belum ada data.</p>
    </div>
  )
}

export default function HorizontalBarChart({
  title,
  description,
  data,
  isLoading,
  mutedLabels = [],
  wideLabels = false,
}: HorizontalBarChartProps) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)

  const allMutedLabels = new Set(['(Belum Terisi)', ...mutedLabels])
  const isLabelMuted = (label: string) => allMutedLabels.has(label)

  const total = data.reduce((sum, d) => sum + d.jumlah, 0)
  const maxVal = data.reduce((m, d) => Math.max(m, d.jumlah), 1)

  function showTooltip(e: React.MouseEvent, label: string, jumlah: number, pct: number) {
    setTooltip({ label, jumlah, pct, x: e.clientX + 12, y: e.clientY - 8 })
  }
  function moveTooltip(e: React.MouseEvent) {
    setTooltip((prev) => (prev ? { ...prev, x: e.clientX + 12, y: e.clientY - 8 } : null))
  }
  function hideTooltip() {
    setTooltip(null)
  }

  return (
    <Card className="flex h-full flex-col overflow-hidden border-t-2 border-t-teal/60">
      <ChartCardHeader
        icon={Building2}
        tone="teal"
        title={title}
        description={description}
        badge={!isLoading && data.length > 0 ? `${data.length} unit` : undefined}
      />
      <CardContent className="flex flex-1 flex-col justify-center pt-2">
        {isLoading ? (
          <SkeletonRows count={4} />
        ) : data.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="flex flex-col justify-center gap-3">
            {data.map((item, index) => {
              const barWidth = maxVal > 0 ? (item.jumlah / maxVal) * 100 : 0
              const pct = total > 0 ? Math.round((item.jumlah / total) * 100) : 0
              const muted = isLabelMuted(item.label)
              return (
                <div
                  key={item.label}
                  className={
                    wideLabels
                      ? '-mx-2 flex cursor-default flex-col gap-1 rounded-lg px-2 py-1.5 transition-colors duration-150 hover:bg-accent/50 sm:flex-row sm:items-center sm:gap-3'
                      : '-mx-2 flex cursor-default items-center gap-3 rounded-lg px-2 py-1.5 transition-colors duration-150 hover:bg-accent/50'
                  }
                  onMouseEnter={(e) => showTooltip(e, item.label, item.jumlah, pct)}
                  onMouseMove={moveTooltip}
                  onMouseLeave={hideTooltip}
                >
                  <span
                    title={item.label}
                    className={
                      wideLabels
                        ? 'text-xs font-medium sm:w-44 sm:shrink-0 sm:truncate md:w-48'
                        : 'w-24 shrink-0 truncate text-xs font-medium sm:w-28'
                    }
                    style={{
                      color: muted ? 'hsl(var(--muted-foreground))' : 'hsl(var(--foreground))',
                    }}
                  >
                    {item.label}
                  </span>
                  <div className="flex flex-1 items-center gap-2.5">
                    <div
                      className="overflow-hidden rounded-md bg-accent/80"
                      style={{ flex: 1, height: 24 }}
                    >
                      <div
                        className="h-full rounded-md transition-all duration-700 ease-out"
                        style={{
                          width: `${barWidth}%`,
                          background: muted
                            ? 'hsl(var(--muted-foreground) / 0.35)'
                            : RANK_GRADIENTS[index % RANK_GRADIENTS.length],
                        }}
                      />
                    </div>
                    <span className="w-16 shrink-0 text-right text-xs font-semibold tabular-nums text-foreground">
                      {item.jumlah}
                      <span className="ml-1 font-normal text-muted-foreground/75">({pct}%)</span>
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>

      {tooltip && (
        <div style={{ ...TOOLTIP_STYLE, left: tooltip.x, top: tooltip.y }}>
          <p style={{ fontWeight: 600, color: 'hsl(var(--foreground))' }}>{tooltip.label}</p>
          <p style={{ color: 'hsl(var(--muted-foreground))', marginTop: 2 }}>
            {tooltip.jumlah} pegawai ({tooltip.pct}%)
          </p>
        </div>
      )}
    </Card>
  )
}
