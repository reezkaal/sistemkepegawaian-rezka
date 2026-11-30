/**
 * CHECKPOINT A3 — Tabel Nilai Cuti Tahunan (N-2/N-1/N).
 *
 * Menampilkan kolom: Nama Pegawai, NIP, N-2, N-1, N untuk tahun yang dipilih.
 * Nilai undefined/null ditampilkan sebagai "—" (bukan angka karangan).
 *
 * TIDAK menampilkan: Jenis Cuti, Periode, Jumlah Hari, Status pengajuan —
 * karena data tersebut tidak tersedia di sheet "NILAI CUTI TAHUNAN" DUK.
 */

import { useState } from 'react'
import { CalendarOff, ArrowUp, ArrowDown, ArrowUpDown, LayoutGrid, Table2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import LeaveUsageDetails, { LeaveMonthChips, LeaveTypeChips } from '@/components/leave/LeaveUsageDetails'
import type { LeaveTableRow, NamaSortDirection } from '@/hooks/useLeaveTable'

interface LeaveYearTableProps {
  items: LeaveTableRow[]
  tahun: number
  isLoading: boolean
  error: string | null
  /** Arah sorting kolom Nama Pegawai saat ini (`null` = urutan default/asli). */
  namaSortDirection: NamaSortDirection
  /** Toggle sorting Nama: klik 1=A-Z, klik 2=Z-A, klik 3=kembali ke default. */
  onToggleNamaSort: () => void
}

/** Indikator arah sorting kolom Nama: default=↕, A-Z=↑, Z-A=↓. */
function NamaSortIcon({ direction }: { direction: NamaSortDirection }) {
  if (direction === 'asc') return <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
  if (direction === 'desc') return <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
  return <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground/60" aria-hidden="true" />
}

const COLUMN_COUNT = 4

function getInitials(nama: string): string {
  const parts = nama.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function RowSkeleton() {
  return (
    <tr>
      {Array.from({ length: COLUMN_COUNT }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 w-full max-w-[8rem] animate-pulse rounded bg-accent" />
        </td>
      ))}
    </tr>
  )
}

/** Nilai kosong -> "—" (bukan "-") + unit "hari" agar mudah dibaca pengguna awam. */
function fmtVal(v: number | undefined): string {
  return v === undefined ? '—' : `${v} hari`
}

export default function LeaveYearTable({
  items,
  tahun,
  isLoading,
  error,
  namaSortDirection,
  onToggleNamaSort,
}: LeaveYearTableProps) {
  const [mobileView, setMobileView] = useState<'card' | 'table'>('card')
  const hasUsageDetails = items.some(
    (row) => row.jenisCutiDipakai !== undefined || row.bulanCutiDipakai !== undefined,
  )
  const colSpan = hasUsageDetails ? COLUMN_COUNT + 2 : COLUMN_COUNT

  return (
    <>
      {/* Toolbar Pilihan Mode Tampilan di HP (< 768px) */}
      <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-2.5 md:hidden">
        <div
          className="inline-flex rounded-lg border border-border bg-background/70 p-0.5"
          role="group"
          aria-label="Pilih mode tampilan data cuti"
        >
          <button
            type="button"
            onClick={() => setMobileView('card')}
            aria-pressed={mobileView === 'card'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all',
              mobileView === 'card'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            Kartu
          </button>
          <button
            type="button"
            onClick={() => setMobileView('table')}
            aria-pressed={mobileView === 'table'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all',
              mobileView === 'table'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
            Tabel
          </button>
        </div>

        {mobileView === 'card' && (
          <button
            type="button"
            onClick={onToggleNamaSort}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <span>Urutkan</span>
            <NamaSortIcon direction={namaSortDirection} />
          </button>
        )}
      </div>

      {/* Mode Kartu untuk layar HP (< 768px) */}
      {mobileView === 'card' && (
        <div className="md:hidden">
          {isLoading && (
            <div className="divide-y divide-border">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="space-y-3 p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 animate-pulse rounded-xl bg-accent" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-4 w-40 animate-pulse rounded bg-accent" />
                      <div className="h-3 w-28 animate-pulse rounded bg-accent" />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="h-12 animate-pulse rounded-lg bg-accent" />
                    <div className="h-12 animate-pulse rounded-lg bg-accent" />
                    <div className="h-12 animate-pulse rounded-lg bg-accent" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!isLoading && error && (
            <div className="px-4 py-8 text-center text-sm text-destructive" role="alert">
              {error}
            </div>
          )}

          {!isLoading && !error && items.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-muted-foreground">
              <CalendarOff className="h-8 w-8" aria-hidden="true" />
              <p className="text-sm">Data tidak ditemukan.</p>
            </div>
          )}

          {!isLoading && !error && items.length > 0 && (
            <div className="divide-y divide-border">
              {items.map((row) => (
                <div
                  key={`${row.nip || 'no-nip'}-${row.nama}-${row.tahun}`}
                  className="space-y-3 p-4 transition-colors hover:bg-primary-soft/30"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-xs font-semibold text-primary ring-1 ring-primary/20"
                      aria-hidden="true"
                    >
                      {getInitials(row.nama)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">{row.nama}</p>
                      <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                        {row.nip || 'NIP belum tercatat'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-lg border border-border/60 bg-background/50 px-2 py-2 text-center dark:bg-background/35">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {tahun - 2} (N-2)
                      </p>
                      <p className="mt-1 text-xs font-bold tabular-nums text-foreground">
                        {fmtVal(row.nMinus2)}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border/60 bg-background/50 px-2 py-2 text-center dark:bg-background/35">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {tahun - 1} (N-1)
                      </p>
                      <p className="mt-1 text-xs font-bold tabular-nums text-foreground">
                        {fmtVal(row.nMinus1)}
                      </p>
                    </div>
                    <div className="rounded-lg border border-primary/25 bg-primary/5 px-2 py-2 text-center">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                        {tahun} (N)
                      </p>
                      <p className="mt-1 text-xs font-bold tabular-nums text-foreground">
                        {fmtVal(row.n)}
                      </p>
                    </div>
                  </div>

                  <LeaveUsageDetails
                    jenisCutiDipakai={row.jenisCutiDipakai}
                    bulanCutiDipakai={row.bulanCutiDipakai}
                    compact
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Mode Tabel: selalu tampil di >= 768px, atau di HP saat memilih mode Tabel */}
      <div className={cn('overflow-x-auto', mobileView === 'card' ? 'hidden md:block' : 'block')}>
        <table className="w-full min-w-[600px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <th scope="col" className="px-4 py-3">
                <button
                  type="button"
                  onClick={onToggleNamaSort}
                  className={`flex items-center gap-1 uppercase tracking-wider transition-colors hover:text-foreground ${
                    namaSortDirection ? 'text-foreground' : 'text-muted-foreground'
                  }`}
                  aria-label={`Urutkan berdasarkan Nama Pegawai ${namaSortDirection === 'asc' ? '(A-Z, klik untuk Z-A)' : namaSortDirection === 'desc' ? '(Z-A, klik untuk urutan default)' : '(urutan default, klik untuk A-Z)'}`}
                >
                  Pegawai
                  <NamaSortIcon direction={namaSortDirection} />
                </button>
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                {tahun - 2} <span className="normal-case text-muted-foreground/70">(N-2)</span>
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                {tahun - 1} <span className="normal-case text-muted-foreground/70">(N-1)</span>
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                {tahun} <span className="normal-case text-muted-foreground/70">(N)</span>
              </th>
              {hasUsageDetails && (
                <>
                  <th scope="col" className="px-4 py-3">
                    Jenis Dipakai
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Bulan Cuti
                  </th>
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && Array.from({ length: 3 }).map((_, i) => <RowSkeleton key={i} />)}

            {!isLoading && error && (
              <tr>
                <td
                  colSpan={colSpan}
                  className="px-4 py-8 text-center text-sm text-destructive"
                  role="alert"
                >
                  {error}
                </td>
              </tr>
            )}

            {!isLoading && !error && items.length === 0 && (
              <tr>
                <td colSpan={colSpan} className="px-4 py-10 text-center">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <CalendarOff className="h-8 w-8" aria-hidden="true" />
                    <p className="text-sm">Data tidak ditemukan.</p>
                  </div>
                </td>
              </tr>
            )}

            {!isLoading &&
              !error &&
              items.map((row) => (
                <tr
                  key={`${row.nip || 'no-nip'}-${row.nama}-${row.tahun}`}
                  className="transition-colors odd:bg-card even:bg-muted/40 hover:bg-primary-soft/50"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-xs font-semibold text-primary ring-1 ring-primary/20"
                        aria-hidden="true"
                      >
                        {getInitials(row.nama)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{row.nama}</p>
                        <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                          {row.nip || 'NIP belum tercatat'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums text-foreground">
                    {fmtVal(row.nMinus2)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums text-foreground">
                    {fmtVal(row.nMinus1)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums text-foreground">
                    {fmtVal(row.n)}
                  </td>
                  {hasUsageDetails && (
                    <>
                      <td className="px-4 py-3 text-xs">
                        <LeaveTypeChips items={row.jenisCutiDipakai} emptyLabel="—" />
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <LeaveMonthChips items={row.bulanCutiDipakai} emptyLabel="—" />
                      </td>
                    </>
                  )}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
