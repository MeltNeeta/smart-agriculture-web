import { Clapperboard } from 'lucide-react'

export function DemoBadge({ className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-bold tracking-wide text-amber-700 ${className}`}
    >
      <Clapperboard size={11} />
      DEMO
    </span>
  )
}
