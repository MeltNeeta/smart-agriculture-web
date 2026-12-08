const BAR_COLORS = {
  LOW: 'bg-danger',
  OK: 'bg-brand-500',
  HIGH: 'bg-warn',
  null: 'bg-gray-300',
}

const TEXT_COLORS = {
  LOW: 'text-danger',
  OK: 'text-brand-700',
  HIGH: 'text-amber-600',
  null: 'text-ink-soft',
}

const LABELS = {
  LOW: 'Rendah',
  OK: 'Normal',
  HIGH: 'Maksimum',
  null: '-',
}

export function LevelBar({ percent, levelState, title, detail, capacityText }) {
  const pct = Math.max(0, Math.min(100, percent ?? 0))
  const state = levelState ?? null

  return (
    <div>
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-ink-soft">{title}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-forest">
            {percent === null || percent === undefined ? '-' : `${pct.toFixed(1)}%`}
            {capacityText && (
              <span className="ml-1.5 text-sm font-semibold text-ink-soft">{capacityText}</span>
            )}
          </p>
        </div>
        <span className={`text-xs font-bold ${TEXT_COLORS[state]}`}>{LABELS[state]}</span>
      </div>

      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
        <div
          className={`h-full rounded-full transition-all duration-700 ${BAR_COLORS[state]}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {detail && <p className="mt-2 text-xs text-ink-soft">{detail}</p>}
    </div>
  )
}
