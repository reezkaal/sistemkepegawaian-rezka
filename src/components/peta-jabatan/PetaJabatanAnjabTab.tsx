import { useMemo, useState } from 'react'
import { ClipboardList, Filter, Info, Search, X } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import EmployeePagination from '@/components/employee/EmployeePagination'
import { formatAnjabDiff, usePagedRows } from '@/components/peta-jabatan/petaJabatanUtils'
import { formatUnitLabel, normalizeBidangKey } from '@/services/petaJabatan'
import type { MonitoringAnjabItem } from '@/types/petaJabatan'

interface PetaJabatanAnjabTabProps {
  items: MonitoringAnjabItem[]
}

const inputCls =
  'h-9 w-full rounded-lg border border-input bg-background/70 px-3 text-sm text-foreground ' +
  'placeholder:text-muted-foreground/50 hover:border-border hover:bg-background ' +
  'focus:border-primary/50 focus:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ' +
  'transition-colors duration-200'

const selectCls =
  'h-9 w-full rounded-lg border border-input bg-background/70 px-3 text-sm text-foreground ' +
  'hover:border-border hover:bg-background focus:border-primary/50 focus:bg-background ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ' +
  'transition-colors duration-200 cursor-pointer'

const labelCls =
  'mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground'

export default function PetaJabatanAnjabTab({ items }: PetaJabatanAnjabTabProps) {
  const [search, setSearch] = useState('')
  const [bidangFilter, setBidangFilter] = useState('')

  const bidangOptions = useMemo(
    () =>
      Array.from(
        new Set(items.map((i) => normalizeBidangKey(i.bidang)).filter(Boolean)),
      ),
    [items],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((item) => {
      const itemBidangKey = normalizeBidangKey(item.bidang)
      const itemBidangLabel = formatUnitLabel(item.bidang).toLowerCase()
      if (bidangFilter && itemBidangKey !== bidangFilter) return false
      if (
        q &&
        !item.jabatan.toLowerCase().includes(q) &&
        !itemBidangLabel.includes(q) &&
        !item.bidang.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [items, search, bidangFilter])

  const { page, totalPages, pageItems, setPage, resetPage } = usePagedRows(filtered)
  const activeCount = [search.trim(), bidangFilter].filter(Boolean).length

  function handleReset() {
    setSearch('')
    setBidangFilter('')
    resetPage()
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2.5 rounded-xl border border-border/80 bg-primary-soft/40 p-3.5">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          Membandingkan jumlah pegawai saat ini terhadap hasil hitung beban kerja (Anjab) per jabatan. Status{' '}
          <span className="font-semibold text-foreground">Kurang</span> berarti beban kerja melebihi jumlah pegawai saat ini, sedangkan{' '}
          <span className="font-semibold text-foreground">Lebih</span> berarti jumlah pegawai saat ini di atas hasil hitung beban kerja.
        </p>
      </div>

      {/* Kartu Filter & Pencarian */}
      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-primary" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  Filter &amp; Pencarian
                </span>
                {activeCount > 0 && (
                  <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-primary">
                    {activeCount} aktif
                  </span>
                )}
              </div>

              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  <span>Reset Filter</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="anjab-filter-cari" className={labelCls}>
                  Cari Jabatan
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/50"
                    aria-hidden="true"
                  />
                  <input
                    id="anjab-filter-cari"
                    type="search"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value)
                      resetPage()
                    }}
                    placeholder="Cari nama jabatan..."
                    className={`${inputCls} pl-8`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="anjab-filter-bidang" className={labelCls}>
                  Unit Kerja / Bidang
                </label>
                <select
                  id="anjab-filter-bidang"
                  value={bidangFilter}
                  onChange={(e) => {
                    setBidangFilter(e.target.value)
                    resetPage()
                  }}
                  className={selectCls}
                >
                  <option value="">Semua Unit Kerja</option>
                  {bidangOptions.map((b) => (
                    <option key={b} value={b}>
                      {formatUnitLabel(b)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Kartu Tabel Perbandingan Beban Kerja */}
      <Card className="overflow-hidden p-0">
        {/* Mode Kartu untuk layar HP (< 768px) */}
        <div className="divide-y divide-border md:hidden">
          {pageItems.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-muted-foreground">
              <ClipboardList className="h-8 w-8" aria-hidden="true" />
              <p className="text-sm">Tidak ada data beban kerja (Anjab) yang sesuai.</p>
            </div>
          ) : (
            pageItems.map((item, idx) => {
              const diff = formatAnjabDiff(item.selisih)
              return (
                <div
                  key={`mob-${item.bidang}-${item.jabatan}-${idx}`}
                  className="space-y-2.5 p-4 transition-colors hover:bg-primary-soft/30"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 break-words font-semibold leading-snug text-foreground">
                      {item.jabatan}
                    </p>
                    <Badge tone={diff.tone} className="shrink-0">
                      {diff.label}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{formatUnitLabel(item.bidang)}</p>
                  <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-muted/40 px-2.5 py-2 text-center text-xs tabular-nums">
                    <div>
                      <p className="text-[11px] text-muted-foreground">Saat Ini</p>
                      <p className="mt-0.5 font-semibold text-foreground">{item.bazeting}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground">Beban Kerja</p>
                      <p className="mt-0.5 font-semibold text-foreground">
                        {item.anjab !== null ? item.anjab.toFixed(2) : item.anjabRaw ?? '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground">Keterangan</p>
                      <p className={`mt-0.5 ${diff.textClass}`}>{diff.label}</p>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Mode Tabel untuk layar >= 768px */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="whitespace-nowrap border-b border-border bg-muted/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="px-4 py-3">Unit Kerja</th>
                <th scope="col" className="px-4 py-3">Jabatan</th>
                <th scope="col" className="px-4 py-3 text-right">Pegawai Saat Ini</th>
                <th scope="col" className="px-4 py-3 text-right">Beban Kerja (Anjab)</th>
                <th scope="col" className="px-4 py-3 text-right">Status Beban</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border tabular-nums">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <ClipboardList className="h-8 w-8" aria-hidden="true" />
                      <p className="text-sm">Tidak ada data beban kerja (Anjab) yang sesuai.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                pageItems.map((item, idx) => {
                  const diff = formatAnjabDiff(item.selisih)
                  return (
                    <tr
                      key={`${item.bidang}-${item.jabatan}-${idx}`}
                      className="transition-colors odd:bg-card even:bg-muted/40 hover:bg-primary-soft/50"
                    >
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge tone="muted">{formatUnitLabel(item.bidang)}</Badge>
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">{item.jabatan}</td>
                      <td className="px-4 py-3 text-right text-foreground">{item.bazeting}</td>
                      <td className="px-4 py-3 text-right font-semibold text-foreground">
                        {item.anjab !== null ? item.anjab.toFixed(2) : item.anjabRaw ?? '-'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Badge tone={diff.tone}>{diff.label}</Badge>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <EmployeePagination
          page={page}
          totalPages={totalPages}
          totalResults={filtered.length}
          onPageChange={setPage}
          unitLabel="jabatan"
        />
      </Card>
    </div>
  )
}
