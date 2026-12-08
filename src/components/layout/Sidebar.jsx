import { NavLink } from 'react-router-dom'
import {
  Activity,
  Droplets,
  LayoutDashboard,
  Sprout,
  X,
} from 'lucide-react'
import { SYSTEM_META } from '../../data/mockData'
import { DemoBadge } from '../common/DemoBadge'
import { StatusPill } from '../common/StatusPill'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/hidroponik', label: 'Monitoring Hidroponik', icon: Sprout },
  { to: '/taman', label: 'Irigasi Taman', icon: Droplets },
  { to: '/sensor', label: 'Monitoring Sensor', icon: Activity },
]

function NavList({ collapsed, onNavigate }) {
  return (
    <nav className="flex flex-col gap-1 px-3">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          title={collapsed ? label : undefined}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              isActive
                ? 'bg-brand-50 text-brand-700'
                : 'text-ink-soft hover:bg-gray-100 hover:text-forest'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  isActive ? 'bg-brand-100 text-brand-700' : 'bg-gray-50 text-ink-soft'
                }`}
              >
                <Icon size={17} />
              </span>
              {!collapsed && <span className="truncate">{label}</span>}
              {isActive && !collapsed && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-500" />
              )}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

function BrandBlock({ collapsed }) {
  return (
    <div className="flex items-center gap-3 px-5 py-5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
        <Sprout size={20} />
      </span>
      {!collapsed && (
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-forest">{SYSTEM_META.name}</p>
          <p className="truncate text-[11px] leading-tight text-ink-soft">{SYSTEM_META.subtitle}</p>
        </div>
      )}
    </div>
  )
}

export function Sidebar({ collapsed, mobileOpen, onCloseMobile }) {
  return (
    <>
      {/* Overlay mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-gray-100 bg-white transition-transform duration-200 md:z-30 md:transition-[width] ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'md:w-[76px]' : 'md:w-[264px]'} md:translate-x-0`}
      >
        {/* Header sidebar */}
        <div className="relative">
          <BrandBlock collapsed={collapsed} />
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu"
            className="absolute right-3 top-4 rounded-md p-1.5 text-ink-soft hover:bg-gray-100 md:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {!collapsed && (
          <p className="px-5 pb-2 text-[11px] font-bold uppercase tracking-wider text-gray-400">
            Menu Utama
          </p>
        )}
        <NavList collapsed={collapsed} onNavigate={onCloseMobile} />

        <div className="mt-auto space-y-3 px-3 pb-4">
          <div className={`rounded-xl bg-surface p-3 ${collapsed ? 'flex justify-center' : ''}`}>
            {collapsed ? (
              <DemoBadge />
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-forest">Sumber Data</span>
                  <DemoBadge />
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-ink-soft">
                  Data simulasi frontend. ESP32-S3 belum terhubung.
                </p>
              </>
            )}
          </div>

          <div className={`flex items-center justify-center gap-2 ${collapsed ? '' : 'justify-between px-1'}`}>
            <StatusPill tone="neutral">{collapsed ? 'OFF' : 'ESP32: offline'}</StatusPill>
          </div>
        </div>
      </aside>
    </>
  )
}
