import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Header from '@/components/layout/Header'
import Sidebar from '@/components/layout/Sidebar'
import { cn } from '@/lib/utils'

// Layout bersama untuk semua halaman protected (/dashboard, /pegawai, /cuti).
// Desktop: sidebar tetap terlihat di kiri (sticky — tidak ikut scroll konten
// utama). Mobile: sidebar jadi overlay yang dibuka lewat tombol menu di Header.
export default function AppShell() {
  const { pathname } = useLocation()
  const mainRef = useRef<HTMLElement | null>(null)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem('simpeg_sidebar_collapsed') === 'true'
    } catch {
      return false
    }
  })

  // Kembalikan posisi scroll <main> ke paling atas setiap berganti halaman
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 })
  }, [pathname])

  // Tutup sidebar mobile dengan tombol Escape
  useEffect(() => {
    if (!mobileNavOpen) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMobileNavOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileNavOpen])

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
      <Header
        onToggleMobileNav={() => setMobileNavOpen((v) => !v)}
        sidebarCollapsed={isCollapsed}
        onToggleDesktopSidebar={toggleDesktopSidebar}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar desktop — sticky, hanya scroll sendiri jika kontennya panjang */}
        <aside
          className={cn(
            'hidden shrink-0 overflow-y-auto border-r border-border bg-card/90 backdrop-blur-md transition-[width] duration-300 ease-in-out dark:bg-card/70 lg:block',
            isCollapsed ? 'w-16' : 'w-64',
          )}
        >
          <Sidebar collapsed={isCollapsed} />
        </aside>

        {/* Sidebar mobile (overlay) */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu navigasi">
            <button
              type="button"
              aria-label="Tutup menu navigasi"
              className="absolute inset-0 bg-foreground/40 backdrop-blur-[2px]"
              onClick={() => setMobileNavOpen(false)}
            />
            <div className="relative z-10 h-full w-64 border-r border-border bg-card shadow-popover">
              <Sidebar
                onNavigate={() => setMobileNavOpen(false)}
                onCloseMobile={() => setMobileNavOpen(false)}
              />
            </div>
          </div>
        )}

        {/* Konten utama — satu-satunya area yang scroll */}
        <main ref={mainRef} className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
