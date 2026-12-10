import { Link } from 'react-router-dom'
import { normalizeTextKey } from '@/services/petaJabatan'
import type { PemangkuPersonLink, ResolvedJabatanRow } from '@/types/petaJabatan'

const MAX_INLINE_PEMANGKU = 4

interface InlinePersonEntry {
  person: PemangkuPersonLink
  asnType: 'PNS' | 'PPPK'
  tusiTeams: string[]
}

function buildEntries(
  row: ResolvedJabatanRow,
  employeeTusiMap: Record<string, string[]>,
): InlinePersonEntry[] {
  const entries: InlinePersonEntry[] = []
  for (const p of row.pemangkuPnsList) {
    entries.push({
      person: p,
      asnType: 'PNS',
      tusiTeams: employeeTusiMap[normalizeTextKey(p.nama)] ?? [],
    })
  }
  for (const p of row.pemangkuPppkList) {
    entries.push({
      person: p,
      asnType: 'PPPK',
      tusiTeams: employeeTusiMap[normalizeTextKey(p.nama)] ?? [],
    })
  }
  return entries
}

export function InlinePemangkuList({
  row,
  employeeTusiMap,
  onSelectJabatan,
}: {
  row: ResolvedJabatanRow
  employeeTusiMap: Record<string, string[]>
  onSelectJabatan: (row: ResolvedJabatanRow) => void
}) {
  const all = buildEntries(row, employeeTusiMap)
  const visible = all.slice(0, MAX_INLINE_PEMANGKU)
  const remaining = all.length - visible.length

  if (all.length === 0) {
    return <span className="text-xs text-muted-foreground">Belum ada pemegang jabatan</span>
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {visible.map(({ person, asnType, tusiTeams }, idx) => {
        const rangkapTim = tusiTeams.length > 0
        const timTitle = rangkapTim ? `Tim Kerja: ${tusiTeams.join(', ')}` : undefined
        const inner = (
          <>
            <span className="break-words">{person.nama}</span>
            {asnType === 'PPPK' && (
              <span className="text-[10px] font-medium text-success">PPPK</span>
            )}
            {rangkapTim && (
              <span
                title={timTitle}
                className="rounded bg-primary-soft px-1 py-0.5 text-[10px] font-medium text-primary-soft-foreground"
              >
                {tusiTeams.length > 1 ? `Rangkap ${tusiTeams.length} tim` : tusiTeams[0]}
              </span>
            )}
          </>
        )

        if (person.nip) {
          return (
            <Link
              key={`${person.nip}-${idx}`}
              to={`/pegawai/${encodeURIComponent(person.nip)}?nama=${encodeURIComponent(person.nama)}`}
              state={{ from: '/peta-jabatan' }}
              title={timTitle}
              className="inline-flex min-h-7 max-w-full flex-wrap items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {inner}
            </Link>
          )
        }

        return (
          <span
            key={`${person.nama}-${idx}`}
            title={timTitle}
            className="inline-flex min-h-7 max-w-full flex-wrap items-center gap-1.5 rounded-md border border-border/80 bg-muted/40 px-2.5 py-1 text-[11px] text-muted-foreground"
          >
            {inner}
          </span>
        )
      })}

      {remaining > 0 && (
        <button
          type="button"
          onClick={() => onSelectJabatan(row)}
          className="inline-flex min-h-7 items-center whitespace-nowrap rounded-md border border-border bg-muted/50 px-2.5 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          +{remaining} lainnya
        </button>
      )}
    </div>
  )
}
