import { AlertTriangle, Info, ShieldAlert, X } from 'lucide-react'

const TONES = {
  danger: {
    wrap: 'border-red-200 bg-red-50',
    icon: 'bg-red-100 text-danger',
    title: 'text-red-800',
    text: 'text-red-700',
    Icon: AlertTriangle,
  },
  warning: {
    wrap: 'border-amber-200 bg-amber-50',
    icon: 'bg-amber-100 text-amber-700',
    title: 'text-amber-800',
    text: 'text-amber-700',
    Icon: ShieldAlert,
  },
  info: {
    wrap: 'border-sky-200 bg-sky-50',
    icon: 'bg-sky-100 text-sky-700',
    title: 'text-sky-800',
    text: 'text-sky-700',
    Icon: Info,
  },
}

export function InfoBanner({ tone = 'info', title, children, onDismiss, className = '' }) {
  const style = TONES[tone] || TONES.info
  const Icon = style.Icon

  return (
    <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${style.wrap} ${className}`}>
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.icon}`}>
        <Icon size={16} />
      </span>
      <div className="min-w-0 flex-1">
        {title && <p className={`text-sm font-semibold ${style.title}`}>{title}</p>}
        <div className={`text-sm leading-relaxed ${style.text}`}>{children}</div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup informasi"
          className={`rounded p-1 ${style.text} opacity-60 transition hover:opacity-100`}
        >
          <X size={15} />
        </button>
      )}
    </div>
  )
}
