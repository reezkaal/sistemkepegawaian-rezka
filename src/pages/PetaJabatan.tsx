/**
 * Halaman Peta Jabatan (/peta-jabatan) — khusus role superadmin & admin.
 *
 * Diselaraskan dengan pola halaman Pegawai, Cuti, dan Persuratan,
 * serta responsif penuh dari layar HP (320px) hingga desktop lebar.
 */

import { useRef } from 'react'
import { RotateCw, AlertCircle, X, Info } from 'lucide-react'
import { usePetaJabatan } from '@/hooks/usePetaJabatan'
import PetaJabatanSummaryCards from '@/components/peta-jabatan/PetaJabatanSummaryCards'
import PetaJabatanFormasiTab from '@/components/peta-jabatan/PetaJabatanFormasiTab'
import PetaJabatanBelumTerpenuhiTab from '@/components/peta-jabatan/PetaJabatanBelumTerpenuhiTab'
import PetaJabatanProyeksiTab from '@/components/peta-jabatan/PetaJabatanProyeksiTab'
import PetaJabatanTusiTab from '@/components/peta-jabatan/PetaJabatanTusiTab'
import PetaJabatanAnjabTab from '@/components/peta-jabatan/PetaJabatanAnjabTab'
import PetaJabatanDetailDrawer from '@/components/peta-jabatan/PetaJabatanDetailDrawer'
import { BULAN_OPTIONS, type FormasiStatus, type PetaJabatanTab } from '@/types/petaJabatan'
import { cn } from '@/lib/utils'

const TAB_ITEMS: Array<{ id: PetaJabatanTab; label: string }> = [
  { id: 'aktif', label: 'Jabatan Terisi' },
  { id: 'belum_terpenuhi', label: 'Butuh Pegawai' },
  { id: 'proyeksi', label: 'Rencana 2026 s.d. 2030' },
  { id: 'tusi', label: 'Tim Kerja' },
  { id: 'anjab', label: 'Beban Kerja' },
]

function PetaJabatanSkeleton() {
  return (
    <div className="space-y-4" aria-label="Memuat data Peta Jabatan" aria-busy="true">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className={cn(
              'flex items-center gap-2.5 rounded-xl border border-border/90 bg-card px-3 py-2.5 shadow-card sm:gap-3 sm:px-4 sm:py-3',
              i === 4 && 'col-span-2 sm:col-span-1',
            )}
          >
            <div className="h-8 w-8 shrink-0 rounded-xl bg-accent motion-safe:animate-pulse sm:h-9 sm:w-9" />
            <div className="flex-1 space-y-1.5">
              <div className="h-4 w-10 rounded bg-accent motion-safe:animate-pulse" />
              <div className="h-3 w-20 rounded bg-accent motion-safe:animate-pulse sm:w-24" />
            </div>
          </div>
        ))}
      </div>

      <div className="h-10 w-full max-w-xl rounded-lg bg-accent motion-safe:animate-pulse" />

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
        <div className="space-y-3 p-4 sm:p-5">
          <div className="h-4 w-40 rounded bg-accent motion-safe:animate-pulse" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="h-9 rounded-lg bg-accent motion-safe:animate-pulse" />
            <div className="h-9 rounded-lg bg-accent motion-safe:animate-pulse" />
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
        <div className="divide-y divide-border">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <div className="h-4 w-full max-w-[10rem] rounded bg-accent motion-safe:animate-pulse" />
              <div className="hidden h-4 w-full max-w-[14rem] rounded bg-accent motion-safe:animate-pulse sm:block" />
              <div className="ml-auto h-7 w-16 shrink-0 rounded-lg bg-accent motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function PetaJabatan() {
  const {
    dataset,
    resolved,
    activeFilledRows,
    zeroAbkEmptyRows,
    unfulfilledRows,
    totalFilledCount,
    totalUnfulfilledCount,
    totalZeroAbkEmptyCount,
    isLoading,
    error,
    refreshError,
    clearRefreshError,
    lastUpdated,
    refetch,
    activeTab,
    setActiveTab,
    tahun,
    setTahun,
    bulan,
    availableYears,
    searchQuery,
    setSearchQuery,
    unitFilter,
    setUnitFilter,
    jenisFilter,
    setJenisFilter,
    statusFilter,
    setStatusFilter,
    unitOptions,
    jenisOptions,
    selectedJabatan,
    setSelectedJabatan,
    resetFilters,
  } = usePetaJabatan()

  const bulanLabel = BULAN_OPTIONS.find((b) => b.value === bulan)?.label ?? `Bulan ${bulan}`
  const periodeLabel =
    dataset && tahun === dataset.currentYear ? `${bulanLabel} ${tahun}` : `Tahun ${tahun}`

  const formattedLastUpdated = lastUpdated
    ? new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(lastUpdated)
    : null

  function handleTabChange(nextTab: PetaJabatanTab, nextStatus?: FormasiStatus | '') {
    setActiveTab(nextTab)
    if (nextStatus !== undefined) {
      setStatusFilter(nextStatus)
      return
    }
    if (nextTab === 'aktif' && statusFilter === 'lowong_total') {
      setStatusFilter('')
    } else if (
      nextTab === 'belum_terpenuhi' &&
      (statusFilter === 'terpenuhi' ||
        statusFilter === 'surplus' ||
        statusFilter === 'kebutuhan_kosong')
    ) {
      setStatusFilter('')
    }
  }

  function tabCount(id: PetaJabatanTab): number | null {
    if (!resolved || !dataset) return null
    switch (id) {
      case 'aktif':
        return totalFilledCount
      case 'belum_terpenuhi':
        return totalUnfulfilledCount
      case 'proyeksi':
        return dataset.proyeksi5Tahun.length
      case 'tusi':
        return dataset.tusiTim.length
      case 'anjab':
        return dataset.monitoringAnjab.length
    }
  }

  function handleTabKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const idx = TAB_ITEMS.findIndex((t) => t.id === activeTab)
    if (idx === -1) return
    let nextIdx: number | null = null
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TAB_ITEMS.length
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + TAB_ITEMS.length) % TAB_ITEMS.length
    else if (e.key === 'Home') nextIdx = 0
    else if (e.key === 'End') nextIdx = TAB_ITEMS.length - 1

    if (nextIdx !== null) {
      e.preventDefault()
      const nextId = TAB_ITEMS[nextIdx].id
      handleTabChange(nextId)
      tabRefs.current[nextId]?.focus()
    }
  }

  const tabRefs = useRef<Partial<Record<PetaJabatanTab, HTMLButtonElement | null>>>({})

  return (
    <div className="space-y-4">
      {/* Page Header — info periode dipadatkan ke subjudul agar tabel langsung terlihat */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Peta Jabatan
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {dataset ? (
              tahun === dataset.currentYear ? (
                <>
                  Periode{' '}
                  <span className="font-medium text-foreground">
                    {bulanLabel} {dataset.currentYear}
                  </span>
                  {totalZeroAbkEmptyCount > 0
                    ? ` · Termasuk ${totalZeroAbkEmptyCount} jabatan tanpa kuota ABK`
                    : ''}
                  {' · Read-only.'}
                </>
              ) : (
                <>
                  Perbandingan kebutuhan <span className="font-medium text-foreground">Tahun {tahun}</span> vs pemegang jabatan{' '}
                  <span className="font-medium text-foreground">
                    {bulanLabel} {dataset.currentYear}
                  </span>
                  {' · Read-only.'}
                </>
              )
            ) : (
              'Daftar jabatan aktif PPSDMPU, pemegang jabatan saat ini, kebutuhan pegawai baru, serta tim kerja unit.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:shrink-0 sm:flex-nowrap sm:self-center">
          {isLoading ? (
            <span className="whitespace-nowrap text-xs text-muted-foreground">Memperbarui data…</span>
          ) : formattedLastUpdated ? (
            <span className="whitespace-nowrap text-xs text-muted-foreground">
              Terakhir diperbarui:{' '}
              <span className="font-medium tabular-nums text-foreground">
                {formattedLastUpdated}
              </span>
            </span>
          ) : null}

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isLoading}
            className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground shadow-sm transition-colors hover:bg-secondary active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Refresh data peta jabatan"
          >
            <RotateCw
              className={cn(
                'h-3.5 w-3.5 text-muted-foreground',
                isLoading && 'motion-safe:animate-spin',
              )}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Alerts */}
      {error && !isLoading && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-semibold">Gagal memuat data Peta Jabatan.</p>
            <p className="mt-0.5 break-words text-destructive/85">{error}</p>
          </div>
        </div>
      )}

      {refreshError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
          <div className="flex min-w-0 items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="break-words">{refreshError}</span>
          </div>
          <button
            type="button"
            onClick={clearRefreshError}
            aria-label="Tutup pesan error"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-destructive/80 transition-colors hover:bg-destructive/20 hover:text-destructive active:bg-destructive/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {!isLoading && resolved?.isOnlyPimpinanExistForYear && (
        <div className="flex items-start gap-2 rounded-xl border border-primary/30 bg-primary-soft/50 p-3.5 text-xs text-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="leading-relaxed">
            Untuk tahun <strong>{tahun}</strong>, baru jabatan pada unit <strong>Pimpinan</strong> yang tercatat aktif. Pilih tahun lain (misalnya {dataset?.currentYear ?? 2026}) untuk melihat seluruh unit kerja.
          </p>
        </div>
      )}

      {/* Main Content */}
      {isLoading && !resolved ? (
        <PetaJabatanSkeleton />
      ) : resolved && dataset ? (
        <>
          <PetaJabatanSummaryCards
            summary={resolved.summary}
            filledCount={totalFilledCount}
            unfulfilledCount={totalUnfulfilledCount}
            activeTab={activeTab}
            onSelectTab={handleTabChange}
          />

          {/* Navigasi Tab — dukungan ArrowLeft/ArrowRight/Home/End + membungkus rapi di layar sempit */}
          <div
            role="tablist"
            aria-label="Bagian informasi Peta Jabatan"
            onKeyDown={handleTabKeyDown}
            className="flex w-full flex-wrap gap-1 rounded-xl border border-border bg-background/70 p-1 md:inline-flex md:w-auto md:max-w-full md:rounded-lg md:p-0.5"
          >
            {TAB_ITEMS.map(({ id, label }) => {
              const isSelected = activeTab === id
              const count = tabCount(id)
              return (
                <button
                  key={id}
                  id={`pj-tab-${id}`}
                  ref={(el) => {
                    tabRefs.current[id] = el
                  }}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  aria-controls={`pj-panel-${id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => handleTabChange(id)}
                  className={cn(
                    'inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-0 md:flex-initial md:rounded-md',
                    isSelected
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <span>{label}</span>
                  {count !== null && (
                    <span
                      className={cn(
                        'tabular-nums text-[11px]',
                        isSelected ? 'text-primary-foreground/85' : 'text-muted-foreground',
                      )}
                    >
                      ({count})
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <div
            role="tabpanel"
            id={`pj-panel-${activeTab}`}
            aria-labelledby={`pj-tab-${activeTab}`}
          >
            {activeTab === 'aktif' && (
              <PetaJabatanFormasiTab
                rows={activeFilledRows}
                zeroAbkEmptyRows={zeroAbkEmptyRows}
                unmatchedDukEmployees={resolved.unmatchedDukEmployees}
                employeeTusiMap={resolved.employeeTusiMap}
                searchQuery={searchQuery}
                onSearchQueryChange={setSearchQuery}
                unitFilter={unitFilter}
                onUnitFilterChange={setUnitFilter}
                jenisFilter={jenisFilter}
                onJenisFilterChange={setJenisFilter}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                unitOptions={unitOptions}
                jenisOptions={jenisOptions}
                tahun={tahun}
                onTahunChange={setTahun}
                availableYears={availableYears}
                onResetFilters={resetFilters}
                onSelectJabatan={setSelectedJabatan}
                periodeLabel={periodeLabel}
              />
            )}

            {activeTab === 'belum_terpenuhi' && (
              <PetaJabatanBelumTerpenuhiTab
                rows={unfulfilledRows}
                searchQuery={searchQuery}
                onSearchQueryChange={setSearchQuery}
                unitFilter={unitFilter}
                onUnitFilterChange={setUnitFilter}
                jenisFilter={jenisFilter}
                onJenisFilterChange={setJenisFilter}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                unitOptions={unitOptions}
                jenisOptions={jenisOptions}
                tahun={tahun}
                onTahunChange={setTahun}
                availableYears={availableYears}
                onResetFilters={resetFilters}
                onSelectJabatan={setSelectedJabatan}
                periodeLabel={periodeLabel}
              />
            )}

            {activeTab === 'proyeksi' && (
              <PetaJabatanProyeksiTab
                proyeksi5Tahun={dataset.proyeksi5Tahun}
                usulanFormasi={dataset.usulanFormasi}
                evaluasiFormasi={dataset.evaluasiFormasi}
              />
            )}

            {activeTab === 'tusi' && (
              <PetaJabatanTusiTab
                tusiTim={dataset.tusiTim}
                employeeLinkMap={resolved.employeeLinkMap}
              />
            )}

            {activeTab === 'anjab' && (
              <PetaJabatanAnjabTab items={dataset.monitoringAnjab} />
            )}
          </div>

          <PetaJabatanDetailDrawer
            item={selectedJabatan}
            employeeTusiMap={resolved.employeeTusiMap}
            periodeLabel={periodeLabel}
            onClose={() => setSelectedJabatan(null)}
          />
        </>
      ) : null}
    </div>
  )
}
