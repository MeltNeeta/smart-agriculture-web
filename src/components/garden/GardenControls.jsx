import { CalendarClock, Droplets, Play, Radio, Square, Umbrella } from 'lucide-react'
import { Card, CardBody } from '../common/Card'
import { StatusPill } from '../common/StatusPill'
import { Button } from '../common/Button'
import { SCHEDULE_WINDOWS, THRESHOLDS } from '../../data/mockData'

function StatusChip({ icon: Icon, label, value, tone }) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg bg-surface px-3 py-2.5">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-brand-600 shadow-sm">
        <Icon size={14} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide text-ink-soft">{label}</p>
        <div className="mt-0.5 flex items-center gap-2">
          <p className="truncate text-sm font-semibold text-forest">{value}</p>
          {tone && <StatusPill tone={tone.tone}>{tone.label}</StatusPill>}
        </div>
      </div>
    </div>
  )
}

export function GardenControls({
  state,
  startBlockedReason,
  readOnly = false,
  onModeChange,
  onStartCycle,
  onStopCycle,
}) {
  const { garden, system } = state
  const mode = system.gardenMode
  const cycle = garden.cycle
  const rainActive = garden.rain.detected && garden.rain.quality === 'valid'

  return (
    <Card>
      <CardBody>
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-base font-semibold text-forest">Kontrol Irigasi</h2>
              <div className="inline-flex rounded-lg bg-gray-100 p-1">
                {['AUTO', 'MANUAL'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => !readOnly && m !== mode && onModeChange(m)}
                    disabled={readOnly}
                    title={readOnly ? 'Hanya Admin yang boleh mengubah mode' : undefined}
                    className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                      mode === m
                        ? 'bg-white text-forest shadow-sm'
                        : 'text-ink-soft hover:text-forest'
                    } ${readOnly ? 'cursor-not-allowed opacity-60' : ''}`}
                  >
                    {m === 'AUTO' ? 'Otomatis' : 'Manual'}
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-1.5 max-w-xl text-sm text-ink-soft">
              {mode === 'AUTO'
                ? 'Siklus menyiram Pipa A lalu Pipa B secara berurutan, satu pipa dalam satu waktu (3 nozel per pipa), sesuai ambang kelembapan tanah.'
                : 'Mode manual: kamu dapat menyiram per pipa - membuka 1 valve menyiram 3 nozel sekaligus. Aturan keselamatan tetap berlaku.'}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {cycle.running ? (
                <Button
                  variant="danger"
                  size="sm"
                  icon={Square}
                  onClick={onStopCycle}
                  disabled={readOnly}
                  title={readOnly ? 'Hanya Admin yang boleh mengubah kontrol' : undefined}
                >
                  Hentikan siklus
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  icon={Play}
                  disabled={readOnly || Boolean(startBlockedReason)}
                  title={
                    readOnly
                      ? 'Hanya Admin yang boleh mengubah kontrol'
                      : startBlockedReason || undefined
                  }
                  onClick={onStartCycle}
                >
                  Jalankan siklus sekarang
                </Button>
              )}
              {readOnly && (
                <span className="self-center text-xs font-medium text-ink-soft">
                  Mode lihat saja - hanya Admin yang boleh mengubah kontrol
                </span>
              )}
              {!readOnly && startBlockedReason && !cycle.running && (
                <span className="self-center text-xs text-danger">{startBlockedReason}</span>
              )}
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 xl:w-[560px]">
            <StatusChip
              icon={Droplets}
              label="Pompa Taman"
              value={garden.pumpGarden.blocked ? 'Diblokir' : garden.pumpGarden.on ? 'Menyala' : 'Mati'}
              tone={
                garden.pumpGarden.blocked
                  ? { tone: 'danger', label: 'Interlock' }
                  : garden.pumpGarden.on
                    ? { tone: 'success', label: 'ON' }
                    : null
              }
            />
            <StatusChip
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
            <StatusChip
              icon={Umbrella}
              label="Sensor Hujan"
              value={garden.rain.quality !== 'valid' ? 'Tidak tersedia' : rainActive ? 'Hujan terdeteksi' : 'Tidak hujan'}
              tone={
                garden.rain.quality !== 'valid'
                  ? { tone: 'danger', label: 'Error' }
                  : rainActive
                    ? { tone: 'warning', label: 'Aktif' }
                    : { tone: 'success', label: 'Normal' }
              }
            />
            <StatusChip
              icon={CalendarClock}
              label="Jadwal & Durasi"
              value={SCHEDULE_WINDOWS.map((w) => `${w.start}-${w.end}`).join(' · ')}
              tone={{ tone: 'info', label: `${THRESHOLDS.pipeWaterSecondsDemo} dtk/pipa` }}
            />
          </div>
        </div>
      </CardBody>
    </Card>
  )
}
