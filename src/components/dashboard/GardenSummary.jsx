import { CalendarClock, Droplet, GitMerge, Radio, Sprout, Umbrella } from 'lucide-react'
import { Card, CardBody } from '../common/Card'
import { StatusPill } from '../common/StatusPill'
import { soilStatus } from '../../utils/safetyRules'
import { SCHEDULE_WINDOWS } from '../../data/mockData'

const TONE_BY_COLOR = {
  success: 'success',
  warning: 'warning',
  danger: 'danger',
  info: 'info',
  neutral: 'neutral',
}

function SoilTile({ zone }) {
  const status = soilStatus(zone.moisture, zone.quality)
  const unavailable = status.key === 'unavailable'

  return (
    <div className="rounded-lg border border-gray-100 bg-surface p-2.5">
      <div className="flex items-center justify-between gap-1">
        <span className="text-xs font-bold text-forest">{zone.id}</span>
        <span className="flex items-center gap-0.5 text-[10px] text-ink-soft">
          <Droplet size={10} />
          {zone.sensorId}
        </span>
      </div>
      <p className="mt-1.5 text-lg font-bold text-forest">
        {unavailable ? (
          <span className="text-xs text-danger">N/A</span>
        ) : (
          <>
            {zone.moisture}
            <span className="ml-0.5 text-xs font-semibold text-ink-soft">%</span>
          </>
        )}
      </p>
      <div className="mt-1">
        <StatusPill tone={TONE_BY_COLOR[status.color]} dot={false}>
          {status.label}
        </StatusPill>
      </div>
    </div>
  )
}

function InfoChip({ icon: Icon, label, value, tone }) {
  return (
    <div className="flex items-start gap-2 rounded-lg bg-surface px-3 py-2.5">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-brand-600 shadow-sm">
        <Icon size={14} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide text-ink-soft">{label}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
          <p className="truncate text-sm font-semibold text-forest">{value}</p>
          {tone && <StatusPill tone={tone.tone}>{tone.label}</StatusPill>}
        </div>
      </div>
    </div>
  )
}

export function GardenSummary({ state }) {
  const { garden, system } = state
  const sensorZones = garden.zones.filter((z) => z.sensorId)
  const noSensorZones = garden.zones.filter((z) => !z.sensorId)
  const rainActive = garden.rain.detected && garden.rain.quality === 'valid'
  const mode = system.gardenMode

  return (
    <Card className="h-full">
      <CardBody>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-forest">Ringkasan Taman</h2>
            <p className="mt-0.5 text-sm text-ink-soft">
              6 zona (2 pipa × 3 nozel) · 4 sensor kelembapan · 1 valve per pipa
            </p>
          </div>
          <StatusPill tone={mode === 'AUTO' ? 'success' : 'info'}>
            Mode {mode}
          </StatusPill>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
            Kelembapan Tanah (4 sensor)
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {sensorZones.map((z) => (
              <SoilTile key={z.id} zone={z} />
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-ink-soft">
            {noSensorZones.map((z) => z.id).join(' & ')} (nozel 3 tiap pipa) berjalan tanpa sensor
            tanah - tetap ikut tersiram saat pipanya aktif.
          </p>
        </div>

        <div className="mt-4">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
            Valve & Pipa (solenoid NC)
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {garden.pipes.map((pipe) => (
              <div
                key={pipe.id}
                className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 ${
                  pipe.valveOpen
                    ? 'border-sky-200 bg-sky-50'
                    : 'border-gray-100 bg-surface'
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    pipe.valveOpen ? 'bg-sky-100 text-sky-600' : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  <GitMerge size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-forest">{pipe.label}</p>
                  <p className="truncate text-[11px] text-ink-soft">
                    Nozel {pipe.zones.join(' · ')}
                  </p>
                </div>
                <StatusPill tone={pipe.valveOpen ? 'success' : 'neutral'}>
                  {pipe.valveOpen ? 'TERBUKA' : 'TERTUTUP'}
                </StatusPill>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <InfoChip
            icon={Sprout}
            label="Pompa Taman"
            value={
              garden.pumpGarden.blocked
                ? 'Diblokir'
                : garden.pumpGarden.on
                  ? 'Menyala'
                  : 'Mati'
            }
            tone={
              garden.pumpGarden.blocked
                ? { tone: 'danger', label: 'Interlock' }
                : garden.pumpGarden.on
                  ? { tone: 'success', label: 'ON' }
                  : null
            }
          />
          <InfoChip
            icon={Radio}
            label="Toren Air Bersih"
            value={`${garden.toren.levelPct}% tersedia`}
            tone={
              garden.toren.levelState === 'LOW'
                ? { tone: 'danger', label: 'Rendah' }
                : garden.toren.levelState === 'HIGH'
                  ? { tone: 'warning', label: 'Penuh' }
                  : { tone: 'success', label: 'Aman' }
            }
          />
          <InfoChip
            icon={Umbrella}
            label="Sensor Hujan"
            value={
              garden.rain.quality !== 'valid'
                ? 'Tidak tersedia'
                : rainActive
                  ? 'Hujan terdeteksi'
                  : 'Tidak hujan'
            }
            tone={
              garden.rain.quality !== 'valid'
                ? { tone: 'danger', label: 'Error' }
                : rainActive
                  ? { tone: 'warning', label: 'Aktif' }
                  : { tone: 'success', label: 'Normal' }
            }
          />
          <InfoChip
            icon={CalendarClock}
            label="Jadwal Siram"
            value={SCHEDULE_WINDOWS.map((w) => `${w.start}-${w.end}`).join(' · ')}
            tone={{ tone: 'info', label: 'Demo' }}
          />
        </div>
      </CardBody>
    </Card>
  )
}
