import { useLocation } from 'react-router-dom'
import { LogOut, Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { SYSTEM_META } from '../../data/mockData'
import { useSystem } from '../../hooks/systemContext'
import { useAuth } from '../../hooks/authContext'
import { useClock } from '../../hooks/useClock'
import { formatClock, formatRelative } from '../../utils/format'
import { DemoBadge } from '../common/DemoBadge'
import { ExportButton } from '../common/ExportButton'
import { NotificationBell } from './NotificationBell'
import { StatusPill } from '../common/StatusPill'

const TITLES = {
  '/': { title: 'Dashboard', subtitle: 'Ringkasan sistem Smart Agriculture' },
  '/hidroponik': {
    title: 'Monitoring Hidroponik',
    subtitle: 'Hydro A & Hydro B - reservoir nutrisi bersama',
  },
  '/taman': { title: 'Irigasi Taman', subtitle: 'Dua pipa, enam nozel, 4 sensor tanah' },
  '/sensor': { title: 'Monitoring Sensor', subtitle: 'Detail data & grafik sensor' },
}

export function Header({ collapsed, onToggleCollapse, onOpenMobile }) {
  const { pathname } = useLocation()
  const { state } = useSystem()
  const { user, logout, hasControl } = useAuth()
  const now = useClock()

  const page = TITLES[pathname] || { title: 'Halaman Tidak Ditemukan', subtitle: SYSTEM_META.name }
  const lastUpdate = state?.system?.lastUpdate

  return (
    <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/90 backdrop-blur">
      <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Buka menu navigasi"
          className="rounded-lg p-2 text-ink-soft transition hover:bg-gray-100 md:hidden"
        >
          <Menu size={20} />
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Buka sidebar' : 'Ciutkan sidebar'}
          className="hidden rounded-lg p-2 text-ink-soft transition hover:bg-gray-100 md:block"
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-bold text-forest sm:text-lg">{page.title}</h1>
          <p className="hidden truncate text-xs text-ink-soft sm:block">{page.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <NotificationBell />
          <ExportButton />

          <div className="hidden text-right lg:block">
            <p className="text-xs font-semibold text-forest">{formatClock(now)}</p>
            <p className="text-[11px] text-ink-soft">
              {lastUpdate ? `Diperbarui ${formatRelative(lastUpdate)}` : 'Memuat...'}
            </p>
          </div>

          <StatusPill tone="warning">Mode DEMO</StatusPill>
          <div className="hidden sm:block">
            <DemoBadge />
          </div>

          <div className="flex items-center gap-1.5 border-l border-gray-100 pl-2 sm:pl-3">
            <span className="hidden text-right md:block">
              <p className="text-xs font-semibold text-forest">{user?.name}</p>
              <p className="text-[11px] text-ink-soft">
                {hasControl ? 'Admin' : 'Viewer - lihat saja'}
              </p>
            </span>
            <button
              type="button"
              onClick={logout}
              aria-label="Keluar"
              title="Keluar"
              className="rounded-lg p-2 text-ink-soft transition hover:bg-gray-100 hover:text-danger"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
