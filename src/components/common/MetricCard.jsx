import { Card, CardBody } from './Card'
import { StatusPill } from './StatusPill'

// Kartu metrik dengan penanganan sensor tidak valid (null -> unavailable)
export function MetricCard({ icon: Icon, label, value, unit, tone = 'neutral', hint, footer }) {
  const unavailable = value === null || value === undefined

  return (
    <Card>
      <CardBody className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 text-ink-soft">
            {Icon && (
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Icon size={16} />
              </span>
            )}
            <span className="text-sm font-medium">{label}</span>
          </div>
          {tone !== 'hidden' && <StatusPill tone={tone}>{footer || (unavailable ? 'Error' : 'Valid')}</StatusPill>}
        </div>

        <div className="mt-3">
          {unavailable ? (
            <p className="text-xl font-bold text-danger">Tidak tersedia</p>
          ) : (
            <p className="text-2xl font-bold tracking-tight text-forest">
              {value}
              {unit && <span className="ml-1 text-sm font-semibold text-ink-soft">{unit}</span>}
            </p>
          )}
        </div>

        {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
      </CardBody>
    </Card>
  )
}
