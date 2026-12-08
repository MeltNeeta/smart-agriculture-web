const TONES = {
  success: 'bg-brand-100 text-brand-800 ring-brand-200',
  warning: 'bg-amber-100 text-amber-800 ring-amber-200',
  danger: 'bg-red-100 text-red-700 ring-red-200',
  info: 'bg-sky-100 text-sky-800 ring-sky-200',
  neutral: 'bg-gray-100 text-gray-600 ring-gray-200',
}

const DOTS = {
  success: 'bg-brand-500',
  warning: 'bg-warn',
  danger: 'bg-danger',
  info: 'bg-info',
  neutral: 'bg-gray-400',
}

export function StatusPill({ tone = 'neutral', children, dot = true, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${TONES[tone] || TONES.neutral} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${DOTS[tone] || DOTS.neutral}`} />}
      {children}
    </span>
  )
}
