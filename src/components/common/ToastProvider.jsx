import { useCallback, useMemo, useRef, useState } from 'react'
import { ToastContext } from '../../hooks/useToast'
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react'

const STYLES = {
  success: { icon: CheckCircle2, className: 'border-brand-200 bg-brand-50 text-brand-800' },
  error: { icon: AlertTriangle, className: 'border-red-200 bg-red-50 text-red-700' },
  info: { icon: Info, className: 'border-sky-200 bg-sky-50 text-sky-700' },
}

let nextId = 1

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timersRef = useRef({})

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id))
    if (timersRef.current[id]) {
      clearTimeout(timersRef.current[id])
      delete timersRef.current[id]
    }
  }, [])

  const push = useCallback(
    (type, message) => {
      const id = nextId++
      setToasts((list) => [...list, { id, type, message }].slice(-4))
      timersRef.current[id] = setTimeout(() => dismiss(id), 4200)
    },
    [dismiss],
  )

  const value = useMemo(
    () => ({
      success: (msg) => push('success', msg),
      error: (msg) => push('error', msg),
      info: (msg) => push('info', msg),
    }),
    [push],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-[60] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2">
        {toasts.map((t) => {
          const style = STYLES[t.type] || STYLES.info
          const Icon = style.icon
          return (
            <div
              key={t.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg ${style.className}`}
            >
              <Icon size={18} className="mt-0.5 shrink-0" />
              <p className="flex-1 text-sm font-medium leading-snug">{t.message}</p>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Tutup notifikasi"
                className="opacity-60 transition hover:opacity-100"
              >
                <X size={16} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
