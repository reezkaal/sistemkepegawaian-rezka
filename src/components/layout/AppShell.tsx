import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Header from '@/components/layout/Header'
import Sidebar from '@/components/layout/Sidebar'
import { cn } from '@/lib/utils'

// Layout bersama untuk semua halaman protected (/dashboard, /pegawai, /cuti).
// Desktop: sidebar tetap terlihat di kiri (sticky — tidak ikut scroll konten
// utama). Mobile: sidebar jadi overlay yang dibuka lewat tombol menu di Header.
// Teknik: wrapper luar h-screen + flex-col; area bawah header flex-1 overflow-hidden;
// hanya <main> yang overflow-y-auto sehingga scroll hanya terjadi di konten utama.
export default function AppShell() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem('simpeg_sidebar_collapsed') === 'true'
    } catch {
      return false
    }
  })

  function toggleDesktopSidebar() {
    setIsCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem('simpeg_sidebar_collapsed', String(next))
      } catch {
        // abaikan jika storage tidak tersedia
      }
      return next
    })
  }

  return (
    <div className="app-canvas flex h-dvh flex-col overflow-hidden">
      {/* Header — tidak scroll, selalu di atas */}
      <Header onToggleMobileNav={() => setMobileNavOpen((v) => !v)} />

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar desktop — sticky, hanya scroll sendiri jika kontennya panjang */}
        <aside
          className={cn(
            'hidden shrink-0 overflow-y-auto border-r border-border bg-card/90 backdrop-blur-md transition-[width] duration-300 ease-in-out dark:bg-card/70 lg:block',
            isCollapsed ? 'w-16' : 'w-64',
          )}
        >
          <Sidebar collapsed={isCollapsed} onToggleCollapse={toggleDesktopSidebar} />
        </aside>

        {/* Sidebar mobile (overlay) */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              type="button"
              aria-label="Tutup menu navigasi"
              className="absolute inset-0 bg-foreground/40 backdrop-blur-[2px]"
              onClick={() => setMobileNavOpen(false)}
            />
            <div
              className={cn(
                'absolute inset-y-0 left-0 w-64 border-r border-border bg-card shadow-popover',
              )}
            >
              <Sidebar onNavigate={() => setMobileNavOpen(false)} />
            </div>
          </div>
        )}

        {/* Konten utama — satu-satunya area yang scroll */}
        <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

