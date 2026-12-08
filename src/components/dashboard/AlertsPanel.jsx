import { AlertTriangle, Info, ShieldAlert } from 'lucide-react'
import { Card, CardBody } from '../common/Card'
import { EmptyState } from '../common/EmptyState'
import { formatRelative } from '../../utils/format'

const LEVEL = {
  danger: { Icon: AlertTriangle, wrap: 'bg-red-50 text-danger', title: 'text-red-800' },
  warning: { Icon: ShieldAlert, wrap: 'bg-amber-50 text-amber-700', title: 'text-amber-800' },
  info: { Icon: Info, wrap: 'bg-sky-50 text-sky-700', title: 'text-sky-800' },
}

export function AlertsPanel({ alerts }) {
  return (
    <Card className="h-full">
      <CardBody className="flex h-full flex-col">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-forest">Peringatan Sistem</h2>
            <p className="mt-0.5 text-sm text-ink-soft">Kondisi yang perlu diperhatikan</p>
          </div>
          <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-danger">
            {alerts.filter((a) => a.level !== 'info').length} aktif
          </span>
        </div>

        {alerts.length === 0 ? (
          <EmptyState
            icon={Info}
            title="Tidak ada peringatan"
            description="Semua kondisi sistem dalam batas normal."
          />
        ) : (
          <ul className="flex max-h-[320px] flex-col gap-2 overflow-y-auto pr-1">
            {alerts.map((a) => {
              const style = LEVEL[a.level] || LEVEL.info
              const Icon = style.Icon
              return (
                <li
                  key={a.id}
                  className="flex items-start gap-2.5 rounded-lg border border-gray-100 bg-white p-3"
                >
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${style.wrap}`}>
                    <Icon size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm font-semibold ${style.title}`}>{a.title}</p>
                      <span className="shrink-0 text-[10px] text-ink-soft">
                        {formatRelative(a.ts)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{a.message}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardBody>
    </Card>
  )
}
