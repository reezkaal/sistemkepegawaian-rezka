/**
 * Dashboard SIMPEG PPSDMPU.
 *
 * Seluruh angka diturunkan dari data aktual GAS/Spreadsheet.
 * Urutan diprioritaskan untuk alur kerja harian admin:
 * Hero ringkas -> KPI -> Pencarian Pegawai & Sisa Cuti -> Grafik distribusi.
 */

import { Users, ShieldCheck, Briefcase, Calendar } from 'lucide-react'
import StatCard, { StatCardSkeleton } from '@/components/dashboard/StatCard'
import EmployeeQuickSearch from '@/components/dashboard/EmployeeQuickSearch'
import StatusKepegawaianChart from '@/components/dashboard/StatusKepegawaianChart'
import HorizontalBarChart from '@/components/dashboard/HorizontalBarChart'
import PendidikanChart from '@/components/dashboard/PendidikanChart'
import GenderChart from '@/components/dashboard/GenderChart'
import UsiaChart from '@/components/dashboard/UsiaChart'
import GolonganChart from '@/components/dashboard/GolonganChart'
import ActivePositionsChart from '@/components/dashboard/ActivePositionsChart'
import { useDashboardSummary } from '@/hooks/useDashboardSummary'
import { useEmployeeCharts } from '@/hooks/useEmployeeCharts'
import { useAuth } from '@/hooks/useAuth'

function getGreetingWIB(): string {
  const hourStr = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    hour: 'numeric',
    hour12: false,
  }).format(new Date())
  const hour = parseInt(hourStr, 10)
  if (hour >= 4 && hour < 11) return 'Selamat Pagi'
  if (hour >= 11 && hour < 15) return 'Selamat Siang'
  if (hour >= 15 && hour < 18) return 'Selamat Sore'
  return 'Selamat Malam'
}

function formatTodayWIB(): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())
}

export default function Dashboard() {
  const { user, role } = useAuth()
  const { summary, isLoading: summaryLoading, error } = useDashboardSummary()
  const { data: chartData, isLoading: chartLoading } = useEmployeeCharts()

  const canAccessAdmin = role === 'superadmin' || role === 'admin'
  const greeting = getGreetingWIB()
  const todayLabel = formatTodayWIB()
  const displayName = user?.displayName?.trim() || 'Pengguna'

  const golonganData = chartData?.golongan ?? []
  const satkerData = (chartData?.satker ?? []).map((d) => ({ label: d.satker, jumlah: d.jumlah }))
  const bidangData = (chartData?.bidang ?? []).map((d) => ({ label: d.bidang, jumlah: d.jumlah }))

  const MAX_ORG_CHART_HEIGHT = 320
  const orgChartHeight = Math.min(
    Math.max(satkerData.length, bidangData.length, 3) * 34 + 40,
    MAX_ORG_CHART_HEIGHT,
  )

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Hero ekspresif bernuansa Sunset Coral — hangat & kontras terhadap sidebar biru dan kartu KPI */}
      <section
        aria-label="Sambutan"
        className="relative overflow-hidden rounded-2xl border border-white/20 bg-gradient-to-br from-[#B8323B] via-[#D44A3E] to-[#E26546] p-5 text-white shadow-popover dark:border-white/15 dark:from-[#8E232E] dark:via-[#A93530] dark:to-[#C04D36] sm:px-7 sm:py-6"
      >
        {/* Pendar cahaya lembut di sudut kanan atas & kiri bawah */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-amber-200/25 blur-3xl"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-white/15 blur-3xl"
        />

        {/* Ilustrasi vektor penerbangan / radar orbit PPSDMPU */}
        <svg
          aria-hidden="true"
          viewBox="0 0 380 150"
          fill="none"
          className="pointer-events-none absolute -right-4 top-0 h-full w-72 select-none opacity-95 sm:right-2 sm:w-88"
        >
          <defs>
            <linearGradient id="heroArcGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
              <stop offset="60%" stopColor="#FDE68A" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#FECDD3" stopOpacity="0.30" />
            </linearGradient>
          </defs>
          <circle cx="282" cy="75" r="106" stroke="url(#heroArcGrad)" strokeWidth="1.25" strokeDasharray="5 6" />
          <circle cx="282" cy="75" r="72" stroke="url(#heroArcGrad)" strokeWidth="1.4" />
          <circle cx="282" cy="75" r="38" fill="#FFFFFF" fillOpacity="0.09" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="1.2" />
          <path
            d="M84 126C148 98 202 58 286 43"
            stroke="url(#heroArcGrad)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="164" cy="84" r="4" fill="#FDE68A" fillOpacity="0.9" />
          <circle cx="226" cy="58" r="3" fill="#FFFFFF" fillOpacity="0.8" />
          <path
            d="M294 37L266 49L278 53L275 66L294 37Z"
            fill="#FFFFFF"
            fillOpacity="0.88"
          />
        </svg>

        <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <span className="inline-flex items-center rounded-full border border-white/25 bg-white/15 px-3 py-0.5 text-xs font-semibold tracking-wide text-white backdrop-blur-sm">
              {greeting}, {displayName}
            </span>
            <h1 className="mt-2 text-xl font-bold tracking-tight text-white sm:text-2xl">
              Data Kepegawaian PPSDMPU
            </h1>
            <p className="mt-1 text-xs text-white/85 sm:text-sm">
              Pusat Pengembangan Sumber Daya Manusia Perhubungan Udara
            </p>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/25 bg-white/15 px-3.5 py-2 text-xs font-medium text-white shadow-sm backdrop-blur-sm">
            <Calendar className="h-3.5 w-3.5 text-white/90" aria-hidden="true" />
            <span>{todayLabel}</span>
          </div>
        </div>
      </section>

      {/* Error global */}
      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3">
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        </div>
      )}

      {/* KPI Utama — 3 kartu */}
      <section aria-label="Ringkasan kepegawaian">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {summaryLoading || !summary ? (
            <>
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
            </>
          ) : (
            <>
              <StatCard
                label="Total Pegawai Aktif"
                value={summary.totalPegawai}
                icon={Users}
                tone="violet"
                variant="bold"
              />
              <StatCard
                label="PNS"
                value={summary.totalPNS}
                icon={ShieldCheck}
                tone="cyan"
                variant="bold"
              />
              <StatCard
                label="PPPK"
                value={summary.totalPPPK}
                icon={Briefcase}
                tone="success"
                variant="bold"
              />
            </>
          )}
        </div>
      </section>

      {/* Alat Harian Utama: Pencarian Pegawai & Sisa Cuti langsung mudah dijangkau */}
      {canAccessAdmin && (
        <section aria-label="Pencarian cepat pegawai dan sisa cuti">
          <EmployeeQuickSearch />
        </section>
      )}

      {/* Distribusi Golongan */}
      <section aria-label="Distribusi golongan pegawai">
        <GolonganChart data={golonganData} isLoading={chartLoading} />
      </section>

      {/* Demografi: Usia + Gender */}
      <section aria-label="Demografi pegawai">
        <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-5">
          <div className="h-full lg:col-span-3">
            <UsiaChart
              data={chartData?.usia ?? []}
              isLoading={chartLoading}
              dataValid={chartData?.usiaDataValid ?? 0}
              totalPegawai={chartData?.totalPegawai ?? 0}
            />
          </div>
          <div className="h-full lg:col-span-2">
            <GenderChart
              data={chartData?.gender ?? []}
              isLoading={chartLoading}
              totalPegawai={chartData?.totalPegawai ?? 0}
            />
          </div>
        </div>
      </section>

      {/* Status Kepegawaian (2 kol kiri) + Distribusi Satker (3 kol kanan) — posisi asli dipertahankan */}
      <section aria-label="Status dan distribusi satker">
        <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-5">
          <div className="h-full lg:col-span-2">
            <StatusKepegawaianChart
              data={chartData?.statusKepegawaian ?? []}
              isLoading={chartLoading}
            />
          </div>
          <div className="h-full lg:col-span-3">
            <HorizontalBarChart
              title="Distribusi Satker"
              description="Jumlah pegawai PPSDMPU dan seluruh UPT"
              data={satkerData}
              isLoading={chartLoading}
              barColor="hsl(var(--teal))"
              height={orgChartHeight}
              wideLabels
            />
          </div>
        </div>
      </section>

      {/* Distribusi Bidang/Bagian berdiri ringkas sesuai tinggi kontennya (tanpa ruang kosong berlebih) */}
      <section aria-label="Distribusi bidang atau bagian">
        <HorizontalBarChart
          title="Distribusi Bidang/Bagian"
          description="Jumlah pegawai aktif PPSDMPU per bidang atau bagian"
          data={bidangData}
          isLoading={chartLoading}
          barColor="hsl(var(--teal))"
          height={orgChartHeight}
          wideLabels
        />
      </section>

      {/* Pendidikan */}
      <section aria-label="Pendidikan pegawai">
        <PendidikanChart
          data={chartData?.pendidikan ?? []}
          isLoading={chartLoading}
          totalPegawai={chartData?.totalPegawai}
        />
      </section>

      {/* Sebaran Jabatan Aktif PPSDMPU (khusus Admin/Superadmin) */}
      {canAccessAdmin && (
        <section aria-label="Sebaran jabatan aktif di kantor">
          <ActivePositionsChart />
        </section>
      )}
    </div>
  )
}
