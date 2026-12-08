import { Card, CardBody } from '../common/Card'
import { StatusPill } from '../common/StatusPill'

export function PumpStatusCard({ icon: Icon, name, on, blocked, reason, sub }) {
  const tone = blocked ? 'danger' : on ? 'success' : 'neutral'
  const label = blocked ? 'Diblokir' : on ? 'ON' : 'OFF'

  return (
    <Card className="h-full">
      <CardBody className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                blocked
                  ? 'bg-red-50 text-danger'
                  : on
                    ? 'bg-brand-50 text-brand-600'
                    : 'bg-gray-50 text-gray-400'
              }`}
            >
              {Icon && <Icon size={16} />}
            </span>
            <span className="text-sm font-medium text-ink">{name}</span>
          </div>
          <StatusPill tone={tone}>{label}</StatusPill>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-ink-soft">
          {blocked && reason ? reason : sub}
        </p>
      </CardBody>
    </Card>
  )
}
