import { useEffect, useRef } from 'react'
import type React from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, X } from 'lucide-react'
import { Badge, type BadgeTone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatAnjabDiff } from '@/components/peta-jabatan/petaJabatanUtils'
import { cn } from '@/lib/utils'
import { formatShortJenisJabatan, normalizeTextKey } from '@/services/petaJabatan'
import type { FormasiStatus, PemangkuPersonLink, ResolvedJabatanRow } from '@/types/petaJabatan'

interface Props {
  item: ResolvedJabatanRow | null
  employeeTusiMap?: Record<string, string[]>
  periodeLabel: string
  onClose: () => void
}

function statusBadgeInfo(status: FormasiStatus): { label: string; tone: BadgeTone } {
  switch (status) {
    case 'lowong_total':
      return { label: 'Belum ada orang (0 terisi)', tone: 'destructive' }
    case 'kurang':
      return { label: 'Masih kurang', tone: 'warning' }
    case 'terpenuhi':
      return { label: 'Terpenuhi', tone: 'success' }
    case 'surplus':
      return { label: 'Berlebih', tone: 'secondary' }
    case 'kebutuhan_kosong':
      return { label: 'Tanpa kuota ABK (0/0)', tone: 'muted' }
  }
}

function PersonChip({
  person,
  tusiTeams = [],
}: {
  person: PemangkuPersonLink
  tusiTeams?: string[]
}) {
  const tusiBadge =
    tusiTeams.length > 0 ? (
      <span
        title={`Tim Kerja: ${tusiTeams.join(', ')}`}
        className="rounded bg-primary-soft px-1.5 py-0.5 text-[10px] font-medium text-primary-soft-foreground"
      >
        {tusiTeams.length > 1 ? `Rangkap ${tusiTeams.length} tim` : tusiTeams[0]}
      </span>
    ) : null

  if (person.nip) {
    return (
      <Link
        to={`/pegawai/${encodeURIComponent(person.nip)}?nama=${encodeURIComponent(person.nama)}`}
        state={{ from: '/peta-jabatan' }}
        className="inline-flex min-h-8 max-w-full flex-wrap items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="break-words">{person.nama}</span>
        {person.golongan && (
          <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
            {person.golongan}
          </span>
        )}
        {tusiBadge}
        <ArrowUpRight className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
      </Link>
    )
  }

  return (
    <span className="inline-flex min-h-8 max-w-full flex-wrap items-center gap-1.5 rounded-lg border border-border/80 bg-muted/60 px-2.5 py-1.5 text-xs text-muted-foreground">
      <span className="break-words">{person.nama}</span>
      {tusiBadge}
      <span className="text-[11px]">(Belum terhubung DUK)</span>
    </span>
  )
}

function selisihClass(val: number): string {
  if (val < 0) return 'text-destructive'
  if (val > 0) return 'text-primary'
  return 'text-success'
}

const sectionHeadingCls =
  'mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground'

export default function PetaJabatanDetailDrawer({
  item,
  employeeTusiMap = {},
  periodeLabel,
  onClose,
}: Props) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!item) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeBtnRef.current?.focus()

    function onWindowKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }

    window.addEventListener('keydown', onWindowKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onWindowKeyDown)
    }
  }, [item, onClose])

  if (!item) return null

  const badge = statusBadgeInfo(item.statusFormasi)

  function handleBackdropClick(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) onClose()
  }

  const p5 = item.proyeksi5Tahun
  const totalPensiun5Th = p5
    ? p5.pensiun['2026'] +
      p5.pensiun['2027'] +
      p5.pensiun['2028'] +
      p5.pensiun['2029'] +
      p5.pensiun['2030']
    : 0

  const anjabDiff = item.anjabInfo ? formatAnjabDiff(item.anjabInfo.selisih) : null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Detail jabatan ${item.jabatan}`}
      className="fixed inset-0 z-50 flex justify-end bg-black/50"
      onClick={handleBackdropClick}
    >
      <div className="flex h-dvh w-full max-w-xl flex-col border-l border-border bg-card shadow-xl">
        {/* Header Drawer */}
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="secondary">{item.unitKerja}</Badge>
              <Badge tone="muted">{formatShortJenisJabatan(item.jenisJabatan)}</Badge>
              {item.kelasJabatan !== null && (
                <Badge tone="muted">Kelas {item.kelasJabatan}</Badge>
              )}
              <Badge tone={badge.tone}>{badge.label}</Badge>
            </div>
            <h2 className="mt-2 break-words text-base font-bold leading-snug text-foreground sm:text-lg">
              {item.jabatan}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Periode pemetaan: {periodeLabel}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup panel detail jabatan"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground active:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body Drawer */}
        <div className="flex-1 divide-y divide-border overflow-y-auto px-4 sm:px-6">
          {/* Kebutuhan & Pengisian PNS vs PPPK */}
          <section aria-label="Kebutuhan dan pengisian pegawai" className="py-4 sm:py-5">
            <h3 className={sectionHeadingCls}>Kebutuhan &amp; Pengisian Pegawai</h3>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[260px] border-collapse text-left text-xs">
                <thead>
                  <tr className="whitespace-nowrap border-b border-border bg-muted/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th scope="col" className="px-3 py-2">Status ASN</th>
                    <th scope="col" className="px-3 py-2 text-right">Kebutuhan</th>
                    <th scope="col" className="px-3 py-2 text-right">Saat Ini</th>
                    <th scope="col" className="px-3 py-2 text-right">Selisih</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular-nums">
                  <tr className="bg-card">
                    <td className="px-3 py-2 font-medium text-foreground">PNS</td>
                    <td className="px-3 py-2 text-right">{item.kebutuhanPns}</td>
                    <td className="px-3 py-2 text-right font-semibold">{item.bezettingPns}</td>
                    <td
                      className={cn(
                        'px-3 py-2 text-right font-semibold',
                        selisihClass(item.selisihPns),
                      )}
                    >
                      {item.selisihPns > 0 ? `+${item.selisihPns}` : item.selisihPns}
                    </td>
                  </tr>
                  <tr className="bg-muted/35">
                    <td className="px-3 py-2 font-medium text-foreground">PPPK</td>
                    <td className="px-3 py-2 text-right">{item.kebutuhanPppk}</td>
                    <td className="px-3 py-2 text-right font-semibold">{item.bezettingPppk}</td>
                    <td
                      className={cn(
                        'px-3 py-2 text-right font-semibold',
                        selisihClass(item.selisihPppk),
                      )}
                    >
                      {item.selisihPppk > 0 ? `+${item.selisihPppk}` : item.selisihPppk}
                    </td>
                  </tr>
                  <tr className="bg-muted/60 font-semibold">
                    <td className="px-3 py-2 text-foreground">Total ASN</td>
                    <td className="px-3 py-2 text-right">{item.kebutuhanTotal}</td>
                    <td className="px-3 py-2 text-right">{item.bezettingTotal}</td>
                    <td className={cn('px-3 py-2 text-right', selisihClass(item.selisihTotal))}>
                      {item.selisihTotal > 0 ? `+${item.selisihTotal}` : item.selisihTotal}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Daftar Pemegang Jabatan */}
          <section aria-label="Pemegang jabatan saat ini" className="py-4 sm:py-5">
            <h3 className={sectionHeadingCls}>
              Pemegang Jabatan Saat Ini ({item.bezettingTotal})
            </h3>

            {item.bezettingTotal === 0 ? (
              <p className="text-xs text-muted-foreground">
                Belum ada pegawai yang menduduki jabatan ini pada periode {periodeLabel}.
              </p>
            ) : (
              <div className="space-y-3">
                {item.pemangkuPnsList.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                      PNS ({item.pemangkuPnsList.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.pemangkuPnsList.map((p, idx) => (
                        <PersonChip
                          key={`${p.nip ?? p.nama}-${idx}`}
                          person={p}
                          tusiTeams={employeeTusiMap[normalizeTextKey(p.nama)] ?? []}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {item.pemangkuPppkList.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                      PPPK ({item.pemangkuPppkList.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.pemangkuPppkList.map((p, idx) => (
                        <PersonChip
                          key={`${p.nip ?? p.nama}-${idx}`}
                          person={p}
                          tusiTeams={employeeTusiMap[normalizeTextKey(p.nama)] ?? []}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Rencana Penempatan Jabatan */}
          {(item.proyeksiPengajuan.length > 0 || item.proyeksiHasilAkhir.length > 0) && (
            <section aria-label="Rencana penempatan jabatan" className="py-4 sm:py-5">
              <h3 className={sectionHeadingCls}>Rencana Penempatan Jabatan</h3>
              <div className="space-y-3">
                {item.proyeksiPengajuan.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                      Usulan penempatan ({item.proyeksiPengajuan.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.proyeksiPengajuan.map((p, idx) => (
                        <PersonChip key={`pengajuan-${p.nama}-${idx}`} person={p} />
                      ))}
                    </div>
                  </div>
                )}
                {item.proyeksiHasilAkhir.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                      Hasil akhir ({item.proyeksiHasilAkhir.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.proyeksiHasilAkhir.map((p, idx) => (
                        <PersonChip key={`hasil-${p.nama}-${idx}`} person={p} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Perbandingan Beban Kerja */}
          {item.anjabInfo && anjabDiff && (
            <section aria-label="Perbandingan beban kerja" className="py-4 sm:py-5">
              <h3 className={sectionHeadingCls}>Perbandingan Beban Kerja (Anjab)</h3>
              <div className="grid grid-cols-3 divide-x divide-border rounded-lg border border-border bg-muted/30 py-2.5 text-center tabular-nums">
                <div className="px-1.5">
                  <p className="text-[11px] text-muted-foreground sm:text-xs">Saat Ini</p>
                  <p className="mt-1 text-sm font-bold text-foreground sm:text-base">
                    {item.anjabInfo.bazeting}
                  </p>
                </div>
                <div className="px-1.5">
                  <p className="text-[11px] text-muted-foreground sm:text-xs">Beban Kerja</p>
                  <p className="mt-1 text-sm font-bold text-foreground sm:text-base">
                    {item.anjabInfo.anjab !== null
                      ? item.anjabInfo.anjab.toFixed(2)
                      : item.anjabInfo.anjabRaw ?? '-'}
                  </p>
                </div>
                <div className="px-1.5">
                  <p className="text-[11px] text-muted-foreground sm:text-xs">Status Beban</p>
                  <p className={`mt-1 text-xs sm:text-sm ${anjabDiff.textClass}`}>
                    {anjabDiff.label}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Proyeksi Pensiun & Usulan Formasi Terkait */}
          {(p5 || item.usulanTerkait.length > 0 || item.evaluasiTerkait.length > 0) && (
            <section aria-label="Proyeksi pensiun dan usulan formasi" className="py-4 sm:py-5">
              <h3 className={sectionHeadingCls}>Proyeksi 2026 s.d. 2030 &amp; Usulan Formasi</h3>
              <div className="space-y-3">
                {p5 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs tabular-nums">
                    <span className="font-medium text-foreground">
                      Pensiun (BUP) 2026 s.d. 2030: <strong>{totalPensiun5Th}</strong> orang
                    </span>
                    <span className="font-medium text-foreground">
                      Usulan rekrutmen 5 tahun: <strong>{p5.totalProyeksi5Tahun}</strong>
                    </span>
                  </div>
                )}

                {item.usulanTerkait.length > 0 && (
                  <div className="divide-y divide-border border-t border-border">
                    {item.usulanTerkait.map((u, idx) => (
                      <div key={`usulan-${idx}`} className="py-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge tone="secondary">{u.tahun}</Badge>
                            <Badge tone="muted">{u.jenisPengadaan}</Badge>
                            <span className="font-semibold text-foreground">{u.jenisFormasi}</span>
                          </div>
                          <div className="flex items-center gap-3 font-medium text-foreground tabular-nums">
                            <span>Formasi: {u.formasi}</span>
                            <span>Realisasi: {u.realisasi}</span>
                          </div>
                        </div>
                        {u.kualifikasiPendidikan && (
                          <p className="mt-1.5 break-words text-muted-foreground">
                            Kualifikasi ({u.jenjangPendidikan}): {u.kualifikasiPendidikan}
                          </p>
                        )}
                        {u.keterangan && (
                          <p className="mt-1 text-xs font-medium text-success">
                            Status: {u.keterangan}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {item.evaluasiTerkait.length > 0 && (
                  <div className="divide-y divide-border border-t border-border">
                    {item.evaluasiTerkait.map((ev, idx) => (
                      <div key={`eval-${idx}`} className="py-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">
                            Evaluasi realisasi {ev.tahun} ({ev.jenisPengadaan})
                          </span>
                          <Badge tone={ev.sisaFormasi === 0 ? 'success' : 'warning'}>
                            {ev.keterangan || `${ev.realisasi}/${ev.formasi}`}
                          </Badge>
                        </div>
                        {ev.kualifikasiPendidikan && (
                          <p className="mt-1 break-words text-muted-foreground">
                            {ev.kualifikasiPendidikan}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-border px-4 py-3 sm:px-6">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
            onClick={onClose}
          >
            Tutup
          </Button>
        </div>
      </div>
    </div>
  )
}
