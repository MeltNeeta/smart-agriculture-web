import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { LoadingScreen } from '../common/LoadingScreen'
import { useSystem } from '../../hooks/systemContext'

export function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { loading, error, state } = useSystem()

  if (loading || (!state && !error)) return <LoadingScreen />

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-surface p-6 text-center">
        <p className="text-sm font-bold text-danger">Gagal memuat data simulasi</p>
        <p className="text-sm text-ink-soft">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Muat ulang
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div
        className={`flex min-h-screen flex-col transition-[padding] duration-200 ${
          collapsed ? 'md:pl-[76px]' : 'md:pl-[264px]'
        }`}
      >
        <Header
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((v) => !v)}
          onOpenMobile={() => setMobileOpen(true)}
        />

        <main className="flex-1 px-4 py-5 sm:px-6 sm:py-6">
          <Outlet />
        </main>

        <footer className="border-t border-gray-100 px-4 py-3 text-center text-[11px] text-ink-soft sm:px-6">
          Smart Agriculture Dashboard - data simulasi (DEMO) untuk pengembangan MVP. Bukan
          pengukuran perangkat sungguhan.
        </footer>
      </div>
    </div>
  )
}
