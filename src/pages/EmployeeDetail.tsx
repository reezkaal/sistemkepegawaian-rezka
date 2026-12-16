/**
 * CHECKPOINT A2/A3 — Halaman Detail Pegawai.
 *
 * Layout multi-section berdasarkan struktur DUK_Copy.xlsx:
 * 1. Header / Profil Pegawai
 * 2. Data Kepegawaian
 * 3. Data Pendidikan
 * 4. Data Pribadi
 * 5. Data Kontak & Administratif
 * 6. Ringkasan Cuti (N-2/N-1/N dari LeaveRecord — berasal dari DUK)
 *
 * CHECKPOINT A3: "Riwayat Cuti" (LeaveHistoryCard) dihapus — data
 * tersebut merupakan mock/contoh tanpa sumber di DUK_Copy.xlsx.
 * Aturan: field kosong/undefined → "-". Tidak ada data yang dikarang.
 */

import { useParams, useNavigate, useSearchParams, useLocation, Navigate } from 'react-router-dom'
import { ArrowLeft, User } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import LeaveSummaryCard from '@/components/leave/LeaveSummaryCard'
import {
  SectionDataKepegawaian,
  SectionDataPendidikan,
  SectionDataPribadi,
  SectionDataKontakAdministratif,
} from '@/components/employee/EmployeeDetailSections'
import { useEmployeeDetail } from '@/hooks/useEmployeeDetail'
import { useLeaveSummary, TAHUN_BERJALAN } from '@/hooks/useLeaveSummary'
import { useAuth } from '@/hooks/useAuth'
import { normalizeNip } from '@/lib/utils'

// ─── BackButton ───────────────────────────────────────────────────────────────

function BackButton() {
  const navigate = useNavigate()
  const location = useLocation()
  const { role } = useAuth()
  const from = (location.state as { from?: string } | null)?.from

  let backTo = role === 'user' ? '/dashboard' : '/pegawai'
  let label = role === 'user' ? 'Kembali ke Dashboard' : 'Kembali ke Daftar Pegawai'

  if (role !== 'user') {
    if (from === '/pegawai-upt') {
      backTo = '/pegawai-upt'
      label = 'Kembali ke Pegawai UPT'
    } else if (from === '/peta-jabatan') {
      backTo = '/peta-jabatan'
      label = 'Kembali ke Peta Jabatan'
    } else if (from === '/dashboard') {
      backTo = '/dashboard'
      label = 'Kembali ke Dashboard'
    }
  }

  return (
    <Button type="button" variant="outline" onClick={() => navigate(backTo)}>
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      {label}
    </Button>
  )
}

function statusKepegawaianTone(status: string): 'secondary' | 'success' | 'warning' {
  if (status === 'PNS' || status === 'CPNS') return 'secondary'
  if (status === 'PPPK' || status === 'PPPK PARUH WAKTU') return 'success'
  return 'warning'
}

function getInitials(nama: string): string {
  const parts = nama.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      <BackButton />
      <Card>
        <CardContent className="space-y-3 p-6">
          <div className="h-6 w-48 animate-pulse rounded bg-accent" />
          <div className="h-4 w-32 animate-pulse rounded bg-accent" />
          <div className="mt-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-4 w-full max-w-sm animate-pulse rounded bg-accent" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ─── EmployeeDetail ───────────────────────────────────────────────────────────

export default function EmployeeDetail() {
  const { nip } = useParams<{ nip: string }>()
  const [searchParams] = useSearchParams()
  const namaParam = searchParams.get('nama') ?? undefined
  const { user, role } = useAuth()
  const { employee, isLoading, error, notFound } = useEmployeeDetail(nip, namaParam)
  const leaveSummary = useLeaveSummary(nip, namaParam)

  // Pengguna biasa (role: user) hanya dapat melihat detail dirinya sendiri
  if (role === 'user' && user?.nip && nip && normalizeNip(user.nip) !== normalizeNip(nip)) {
    return <Navigate to={`/pegawai/${encodeURIComponent(user.nip)}`} replace />
  }

  if (isLoading) {
    return <LoadingSkeleton />
  }

  if (error) {
    return (
      <div className="space-y-4">
        <BackButton />
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (notFound || !employee) {
    return (
      <div className="space-y-4">
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <User className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-medium text-foreground">Data pegawai tidak ditemukan.</p>
            <BackButton />
          </CardContent>
        </Card>
      </div>
    )
  }

  // Nama lengkap dengan gelar (jika tersedia)
  const gelarDepan = employee.gelarDepan?.trim() ?? ''
  const gelarBelakang = employee.gelarBelakang?.trim() ?? ''
  const namaLengkap = [gelarDepan, employee.nama, gelarBelakang]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="space-y-4">
      <BackButton />

      {/* ── 1. Header / Profil Pegawai (M3 Expressive Tonal Banner) ── */}
      <Card className="relative overflow-hidden rounded-2xl border-primary/25 bg-gradient-to-br from-primary/[0.14] via-primary/[0.06] to-violet/[0.08] dark:border-primary/35 dark:from-primary/[0.24] dark:via-primary/[0.12] dark:to-card">
        <svg
          aria-hidden="true"
          viewBox="0 0 280 120"
          fill="none"
          className="pointer-events-none absolute -right-4 -top-2 h-full w-64 select-none text-primary/[0.14] dark:text-primary/[0.20]"
        >
          <circle cx="220" cy="60" r="82" stroke="currentColor" strokeWidth="1.25" strokeDasharray="4 5" />
          <circle cx="220" cy="60" r="52" stroke="currentColor" strokeWidth="1.25" />
          <path d="M90 100C140 78 178 46 236 34" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>

        <CardHeader className="relative z-10 flex flex-col gap-3 space-y-0 sm:flex-row sm:items-start sm:gap-4">
          <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:gap-4">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-sm font-bold text-primary-foreground shadow-sm ring-2 ring-primary/25 sm:h-14 sm:w-14 sm:text-base"
              aria-hidden="true"
            >
              {getInitials(employee.nama)}
            </div>
            <div className="min-w-0 flex-1">
              <CardTitle className="text-lg leading-snug sm:text-xl">{namaLengkap}</CardTitle>
              <p className="mt-1 text-sm font-medium tabular-nums text-foreground/75">
                NIP: {employee.nip}
              </p>
              {employee.jabatan && (
                <p className="mt-0.5 text-sm text-foreground/75">{employee.jabatan}</p>
              )}
              {typeof employee.aktifBulanCount === 'number' && (
                <p className="mt-1.5 text-xs text-foreground/70">
                  Masa Aktif Kantor:{' '}
                  <span className="font-semibold text-foreground">
                    {employee.aktifBulanCount > 0 &&
                    (employee.aktifPeriode || (employee.aktifMulai && employee.aktifSampai))
                      ? `${employee.aktifBulanCount} bulan (${employee.aktifPeriode ?? `${employee.aktifMulai} – ${employee.aktifSampai}`})`
                      : `${employee.aktifBulanCount} bulan (belum ada centang aktif)`}
                  </span>
                </p>
              )}
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Badge tone={employee.statusAktif ? 'success' : 'muted'} className="shadow-sm">
              {employee.statusAktif ? 'Aktif' : 'Tidak Aktif'}
            </Badge>
            <Badge tone={statusKepegawaianTone(employee.statusKepegawaian)} className="shadow-sm">
              {employee.statusKepegawaian && employee.statusKepegawaian !== '-'
                ? employee.statusKepegawaian
                : 'OS'}
            </Badge>
          </div>
        </CardHeader>
      </Card>

      {/* ── 2. Data Kepegawaian ────────────────────────────────────── */}
      <SectionDataKepegawaian employee={employee} />

      {/* ── 3. Data Pendidikan ─────────────────────────────────────── */}
      <SectionDataPendidikan employee={employee} />

      {/* ── 4. Data Pribadi ────────────────────────────────────────── */}
      <SectionDataPribadi employee={employee} />

      {/* ── 5. Data Kontak & Administratif ────────────────────────── */}
      <SectionDataKontakAdministratif employee={employee} />

      {/* ── 6. Ringkasan Cuti N-2/N-1/N (dari LeaveRecord/DUK) ──────── */}
      {/*
        CHECKPOINT A3: hanya LeaveSummaryCard yang dipertahankan.
        "Riwayat Cuti" (LeaveHistoryCard) telah dihapus karena datanya
        merupakan mock tanpa sumber di DUK_Copy.xlsx.
      */}
      <LeaveSummaryCard
        record={leaveSummary.record}
        isLoading={leaveSummary.isLoading}
        error={leaveSummary.error}
        notFound={leaveSummary.notFound}
        tahunBerjalan={TAHUN_BERJALAN}
      />
    </div>
  )
}
