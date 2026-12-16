import { Sun, Moon } from 'lucide-react'
import { useTheme } from '@/hooks/useTheme'
import { cn } from '@/lib/utils'

/**
 * Sliding pill switch Light / Dark bergaya macOS — dipakai di Header & Login.
 * Pilihan tersimpan di localStorage lewat useTheme (lihat hooks/useTheme.tsx).
 */
export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  function handleToggle() {
    setTheme(isDark ? 'light' : 'dark')
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Mode Gelap aktif, klik untuk pindah ke Mode Terang' : 'Mode Terang aktif, klik untuk pindah ke Mode Gelap'}
      title={isDark ? 'Pindah ke Mode Terang' : 'Pindah ke Mode Gelap'}
      onClick={handleToggle}
      className="group relative inline-flex h-9 w-[66px] shrink-0 items-center rounded-full border border-border/80 bg-muted/90 p-1 shadow-inner transition-colors duration-300 ease-soft hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-secondary/90"
    >
      {/* Track icons (kiri: Terang, kanan: Gelap) */}
      <span
        aria-hidden="true"
        className="grid h-full w-full grid-cols-2 place-items-center"
      >
        <Sun className="h-3.5 w-3.5 text-muted-foreground/70 transition-opacity duration-200" />
        <Moon className="h-3.5 w-3.5 text-muted-foreground/70 transition-opacity duration-200" />
      </span>

      {/* Sliding thumb pill */}
      <span
        aria-hidden="true"
        className={cn(
          'absolute left-1 top-1 flex h-[26px] w-7 items-center justify-center rounded-full transition-all duration-300 ease-soft motion-reduce:transition-none',
          isDark
            ? 'translate-x-7 bg-primary text-primary-foreground shadow-sm ring-1 ring-primary/40'
            : 'translate-x-0 bg-card text-amber shadow-card ring-1 ring-border/70',
        )}
      >
        {isDark ? (
          <Moon className="h-3.5 w-3.5" />
        ) : (
          <Sun className="h-3.5 w-3.5" />
        )}
      </span>
    </button>
  )
}
