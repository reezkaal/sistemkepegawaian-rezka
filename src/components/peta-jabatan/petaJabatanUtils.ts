import { useState } from 'react'
import type { BadgeTone } from '@/components/ui/badge'
import type { FormasiStatus } from '@/types/petaJabatan'

export const PETA_PAGE_SIZE = 15

export function statusBadge(status: FormasiStatus): { label: string; tone: BadgeTone } {
  switch (status) {
    case 'lowong_total':
      return { label: 'Belum ada orang', tone: 'destructive' }
    case 'kurang':
      return { label: 'Masih kurang', tone: 'warning' }
    case 'terpenuhi':
      return { label: 'Terpenuhi', tone: 'success' }
    case 'surplus':
      return { label: 'Berlebih', tone: 'secondary' }
    case 'kebutuhan_kosong':
      return { label: 'Tanpa kuota ABK', tone: 'muted' }
  }
}

export function formatSelisih(val: number): string {
  return val > 0 ? `+${val}` : String(val)
}

export function selisihTextClass(val: number): string {
  if (val < 0) return 'font-semibold text-destructive'
  if (val > 0) return 'font-semibold text-primary'
  return 'font-semibold text-success'
}

/**
 * Di sheet Monitoring Anjab, rumus selisih = ROUND(Anjab) - Bazeting:
 * - selisih > 0 artinya beban kerja lebih besar daripada pegawai saat ini (kurang orang)
 * - selisih < 0 artinya pegawai saat ini melebihi hitung beban kerja (lebih orang)
 * - selisih === 0 artinya jumlah pegawai sesuai dengan beban kerja
 */
export function formatAnjabDiff(selisih: number): {
  label: string
  tone: BadgeTone
  textClass: string
} {
  if (selisih > 0) {
    return {
      label: `Kurang ${selisih}`,
      tone: 'warning',
      textClass: 'font-semibold text-warning',
    }
  }
  if (selisih < 0) {
    return {
      label: `Lebih ${Math.abs(selisih)}`,
      tone: 'secondary',
      textClass: 'font-semibold text-primary',
    }
  }
  return {
    label: 'Sesuai (0)',
    tone: 'success',
    textClass: 'font-semibold text-success',
  }
}

/** Paginasi sisi klien dengan pola yang sama seperti daftar Pegawai. */
export function usePagedRows<T>(rows: T[], pageSize: number = PETA_PAGE_SIZE) {
  const [page, setPage] = useState(1)
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pageItems = rows.slice((safePage - 1) * pageSize, safePage * pageSize)
  return {
    page: safePage,
    totalPages,
    pageItems,
    setPage,
    resetPage: () => setPage(1),
  }
}
