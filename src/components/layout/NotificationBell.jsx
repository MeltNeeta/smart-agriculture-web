import { useEffect, useRef, useState } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import { useSystem } from '../../hooks/systemContext'
import { formatRelative } from '../../utils/format'

const STORAGE_KEY = 'saw.readAlerts'

const LEVEL_DOT = {
  danger: 'bg-danger',
  warning: 'bg-warn',
  info: 'bg-sky-500',
}

const LEVEL_TEXT = {
  danger: 'text-danger',
  warning: 'text-warn',
  info: 'text-sky-600',
}

function loadRead() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveRead(ids) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
  } catch {
    // localStorage tidak tersedia - abaikan (state tetap di memori)
  }
}

export function NotificationBell() {
  const { state } = useSystem()
  const [open, setOpen] = useState(false)
  const [readIds, setReadIds] = useState(loadRead)
  const rootRef = useRef(null)

  const alerts = state?.alerts ?? []
  const unreadCount = alerts.filter((a) => !readIds.includes(a.id)).length

  useEffect(() => {
    if (!open) return
    const onDocClick = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false)
    }
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onEsc)
    }
  }, [open])

  const markAllRead = () => {
    const ids = Array.from(new Set([...readIds, ...alerts.map((a) => a.id)]))
    setReadIds(ids)
    saveRead(ids)
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label="Notifikasi"
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-lg p-2 text-ink-soft transition hover:bg-gray-100"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Daftar notifikasi"
          className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-gray-100 bg-white shadow-xl"
        >
          <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-3">
            <div>
              <p className="text-sm font-bold text-forest">Notifikasi</p>
              <p className="text-[11px] text-ink-soft">
                {unreadCount > 0 ? `${unreadCount} belum dibaca` : 'Semua sudah dibaca'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold text-brand-700 transition hover:bg-brand-50"
              >
                <CheckCheck size={13} />
                Tandai semua
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {alerts.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-ink-soft">
                Belum ada notifikasi
              </p>
            ) : (
              alerts.map((a) => {
                const isRead = readIds.includes(a.id)
                return (
                  <div
                    key={a.id}
                    className={`border-b border-gray-50 px-4 py-3 last:border-0 ${
                      isRead ? '' : 'bg-sky-50/60'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          LEVEL_DOT[a.level] || 'bg-gray-300'
                        } ${isRead ? 'opacity-40' : ''}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p
                            className={`truncate text-xs font-bold ${
                              isRead ? 'text-ink-soft' : 'text-forest'
                            }`}
                          >
                            {a.title}
                          </p>
                          <span className="shrink-0 text-[10px] text-ink-soft">
                            {formatRelative(a.ts)}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-ink-soft">
                          {a.message}
                        </p>
                        <p
                          className={`mt-1 text-[10px] font-bold uppercase ${
                            LEVEL_TEXT[a.level] || 'text-ink-soft'
                          }`}
                        >
                          {a.level}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
