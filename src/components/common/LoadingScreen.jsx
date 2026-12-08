import { Sprout } from 'lucide-react'

export function LoadingScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg">
        <Sprout size={26} className="pulse-soft" />
      </span>
      <div className="text-center">
        <p className="text-sm font-semibold text-forest">Memuat dashboard...</p>
        <p className="mt-1 text-xs text-ink-soft">Menyiapkan data simulasi (DEMO)</p>
      </div>
      <div className="h-1.5 w-40 overflow-hidden rounded-full bg-gray-200">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-brand-500" />
      </div>
    </div>
  )
}
