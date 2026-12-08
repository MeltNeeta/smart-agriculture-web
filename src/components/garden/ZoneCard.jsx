import { MapPin } from 'lucide-react'
import { Card, CardBody } from '../common/Card'
import { StatusPill } from '../common/StatusPill'
import { soilStatus } from '../../utils/safetyRules'

const QUEUE_LABELS = {
  idle: null,
  waiting: { tone: 'info', label: 'Antre' },
  watering: { tone: 'success', label: 'Menyiram' },
  done: { tone: 'neutral', label: 'Selesai' },
  skipped: { tone: 'warning', label: 'Lewat (sensor error)' },
}

const TONE_BY_COLOR = {
  success: 'success',
  warning: 'warning',
  danger: 'danger',
  info: 'info',
  neutral: 'neutral',
}

export function ZoneCard({
  zone,
  pipe,
  mode,
  progressPct,
  remainingSec,
}) {
  const status = soilStatus(zone.moisture, zone.quality)
  const unavailable = status.key === 'unavailable'
  const noSensor = status.key === 'nosensor'
  const noValue = unavailable || noSensor
  const queue = QUEUE_LABELS[pipe.queueState]
  const watering = pipe.valveOpen

  return (
    <Card className={`h-full transition ${watering ? 'ring-2 ring-brand-400' : ''}`}>
      <CardBody className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-forest">{zone.label}</h3>
            <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-ink-soft">
              <MapPin size={11} />
              {zone.sensorId ? `Sensor ${zone.sensorId} · Nozel ${zone.nozzle}` : `Tanpa sensor · Nozel ${zone.nozzle}`}
            </span>
          </div>
          {queue && <StatusPill tone={queue.tone}>{queue.label}</StatusPill>}
        </div>

        <div className="mt-3 flex items-end justify-between">
          <div>
            <p className="text-2xl font-bold tracking-tight text-forest">
              {noSensor ? (
                <span className="text-base text-ink-soft">Tanpa sensor</span>
              ) : unavailable ? (
                <span className="text-base text-danger">Tidak tersedia</span>
              ) : (
                <>
                  {zone.moisture}
                  <span className="ml-0.5 text-sm font-semibold text-ink-soft">%</span>
                </>
              )}
            </p>
            <p className="text-[11px] text-ink-soft">Kelembapan tanah</p>
          </div>
          <StatusPill tone={TONE_BY_COLOR[status.color]}>{status.label}</StatusPill>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-gray-100">
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              noValue ? 'bg-gray-300' : status.key === 'dry' ? 'bg-warn' : status.key === 'wet' ? 'bg-sky-400' : 'bg-brand-500'
            }`}
            style={{ width: noValue ? '0%' : `${Math.min(100, zone.moisture ?? 0)}%` }}
          />
        </div>

        <div className="mt-3 space-y-1.5 text-xs">
          <div className="flex items-center justify-between rounded-md bg-surface px-2.5 py-1.5">
            <span className="text-ink-soft">Valve {pipe.label} (NC)</span>
            <span className={`font-semibold ${pipe.valveOpen ? 'text-sky-600' : 'text-ink-soft'}`}>
              {pipe.valveOpen ? 'Terbuka' : 'Tertutup'}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-md bg-surface px-2.5 py-1.5">
            <span className="text-ink-soft">Status penyiraman</span>
            <span className={`font-semibold ${watering ? 'text-brand-700' : 'text-ink-soft'}`}>
              {watering ? `Aktif via ${pipe.label}` : 'Tidak menyiram'}
            </span>
          </div>
        </div>

        {watering && (
          <div className="mt-3">
            <div className="flex items-center justify-between text-[11px] font-medium text-brand-700">
              <span>{mode === 'AUTO' ? 'Siklus otomatis' : 'Penyiraman manual'}</span>
              <span>{Math.max(0, remainingSec ?? 0)} dtk lagi</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-brand-100">
              <div
                className="h-full rounded-full bg-brand-500 transition-all duration-500"
                style={{ width: `${Math.min(100, progressPct)}%` }}
              />
            </div>
          </div>
        )}

        <p className="mt-auto pt-3 text-center text-[11px] leading-snug text-ink-soft">
          Kontrol siram ada di diagram per pipa
        </p>
      </CardBody>
    </Card>
  )
}
