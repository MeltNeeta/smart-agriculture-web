import { Activity, Droplets, Settings, SlidersHorizontal, Sprout } from 'lucide-react'
import { Card, CardBody } from '../common/Card'
import { EmptyState } from '../common/EmptyState'
import { formatClock } from '../../utils/format'

const TYPE_META = {
  system: { Icon: Settings, color: 'bg-gray-100 text-gray-500' },
  sensor: { Icon: Activity, color: 'bg-sky-50 text-sky-600' },
  pump: { Icon: Droplets, color: 'bg-brand-50 text-brand-600' },
  garden: { Icon: Sprout, color: 'bg-brand-50 text-brand-700' },
  control: { Icon: SlidersHorizontal, color: 'bg-amber-50 text-amber-600' },
}

export function ActivityFeed({ activities }) {
  return (
    <Card>
      <CardBody>
        <div className="mb-3">
          <h2 className="text-base font-semibold text-forest">Aktivitas Terbaru</h2>
          <p className="mt-0.5 text-sm text-ink-soft">Riwayat kejadian simulasi terakhir</p>
        </div>

        {activities.length === 0 ? (
          <EmptyState title="Belum ada aktivitas" description="Kejadian sistem akan muncul di sini." />
        ) : (
          <ul className="relative flex flex-col gap-0">
            {activities.map((a, i) => {
              const meta = TYPE_META[a.type] || TYPE_META.system
              const Icon = meta.Icon
              return (
                <li key={a.id} className="relative flex gap-3 pb-4 last:pb-0">
                  {i < activities.length - 1 && (
                    <span className="absolute left-[13px] top-7 h-[calc(100%-18px)] w-px bg-gray-100" />
                  )}
                  <span className={`z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${meta.color}`}>
                    <Icon size={13} />
                  </span>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <p className="text-sm leading-snug text-ink">{a.message}</p>
                    <p className="mt-0.5 text-[11px] text-ink-soft">{formatClock(a.ts)}</p>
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
