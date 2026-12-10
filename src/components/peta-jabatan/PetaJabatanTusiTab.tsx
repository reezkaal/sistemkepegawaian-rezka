import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Filter, Search, Users, X } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { normalizeTextKey } from '@/services/petaJabatan'
import type { PemangkuPersonLink, TusiTimItem } from '@/types/petaJabatan'

interface PetaJabatanTusiTabProps {
  tusiTim: TusiTimItem[]
  employeeLinkMap: Record<string, PemangkuPersonLink>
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

export default function PetaJabatanTusiTab({
  tusiTim,
  employeeLinkMap,
}: PetaJabatanTusiTabProps) {
  const [query, setQuery] = useState('')
  const [unitFilter, setUnitFilter] = useState('')

  const unitOptions = useMemo(
    () => Array.from(new Set(tusiTim.map((t) => t.unitKerja).filter(Boolean))),
    [tusiTim],
  )

  const filteredTeams = useMemo(() => {
    const q = query.trim().toLowerCase()
    return tusiTim.filter((team) => {
      if (unitFilter && team.unitKerja !== unitFilter) return false
      if (!q) return true
      if (team.namaTim.toLowerCase().includes(q) || team.unitKerja.toLowerCase().includes(q)) {
        return true
      }
      return team.butirTusi.some(
        (b) =>
          b.uraian.toLowerCase().includes(q) ||
          b.anggota.some((a) => a.toLowerCase().includes(q)),
      )
    })
  }, [tusiTim, query, unitFilter])

  const activeCount = [query.trim(), unitFilter].filter(Boolean).length

  function handleReset() {
    setQuery('')
    setUnitFilter('')
  }

  return (
    <div className="space-y-4">
      {/* Kartu Filter & Pencarian — selaras dengan menu Pegawai & Persuratan */}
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
                <label htmlFor="tusi-filter-cari" className={labelCls}>
                  Cari Tim, Tugas, atau Anggota
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/50"
                    aria-hidden="true"
                  />
                  <input
                    id="tusi-filter-cari"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari nama tim, uraian tugas, atau pegawai..."
                    className={`${inputCls} pl-8`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="tusi-filter-unit" className={labelCls}>
                  Unit Kerja
                </label>
                <select
                  id="tusi-filter-unit"
                  value={unitFilter}
                  onChange={(e) => setUnitFilter(e.target.value)}
                  className={selectCls}
                >
                  <option value="">Semua Unit ({tusiTim.length} tim)</option>
                  {unitOptions.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {filteredTeams.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 px-4 py-10 text-center text-muted-foreground">
            <Users className="h-8 w-8" aria-hidden="true" />
            <p className="text-sm font-medium text-foreground">
              Tidak ada tim kerja yang sesuai dengan pencarian.
            </p>
            <p className="text-xs text-muted-foreground">
              Ubah kata kunci pencarian atau pilih unit kerja lain.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredTeams.map((team) => {
            const uniqueMemberCount = new Set(
              team.butirTusi.flatMap((b) => b.anggota.map((a) => normalizeTextKey(a))),
            ).size

            return (
              <Card key={team.namaTim} className="flex flex-col overflow-hidden p-0">
                <div className="border-b border-border bg-muted/40 px-4 py-3.5 sm:px-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Badge tone="secondary">{team.unitKerja}</Badge>
                      <h3 className="mt-2 text-base font-semibold text-foreground">
                        {team.namaTim}
                      </h3>
                    </div>
                    <Badge tone="muted" className="shrink-0">
                      <Users className="h-3 w-3" aria-hidden="true" />
                      <span>{uniqueMemberCount} personel</span>
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {team.butirTusi.length} butir uraian tugas tercatat
                  </p>
                </div>

                <CardContent className="flex-1 p-0">
                  <ul className="divide-y divide-border">
                    {team.butirTusi.map((butir, idx) => (
                      <li
                        key={`${team.namaTim}-${idx}`}
                        className="px-4 py-3.5 transition-colors odd:bg-card even:bg-muted/25 hover:bg-primary-soft/30 sm:px-5"
                      >
                        <p className="text-xs leading-relaxed text-foreground">{butir.uraian}</p>
                        {butir.anggota.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {butir.anggota.map((nama, mIdx) => {
                              const match = employeeLinkMap[normalizeTextKey(nama)]
                              if (match?.nip) {
                                return (
                                  <Link
                                    key={`${nama}-${mIdx}`}
                                    to={`/pegawai/${encodeURIComponent(match.nip)}?nama=${encodeURIComponent(match.nama)}`}
                                    state={{ from: '/peta-jabatan' }}
                                    className="inline-flex min-h-7 max-w-full flex-wrap items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                  >
                                    <span className="break-words">{match.nama}</span>
                                    <ArrowUpRight className="h-2.5 w-2.5 shrink-0 opacity-70" aria-hidden="true" />
                                  </Link>
                                )
                              }
                              return (
                                <span
                                  key={`${nama}-${mIdx}`}
                                  className="inline-flex min-h-7 max-w-full items-center break-words rounded-md border border-border/80 bg-muted/40 px-2.5 py-1 text-[11px] text-muted-foreground"
                                >
                                  {nama}
                                </span>
                              )
                            })}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
