import { Check, Clock, Minus, Timer, X } from 'lucide-react'
import { Card, CardBody } from '../common/Card'
import { StatusPill } from '../common/StatusPill'
import { THRESHOLDS } from '../../data/mockData'

function StepIcon({ state }) {
  if (state === 'done') {
    return (
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-white shadow-sm">
        <Check size={16} />
      </span>
    )
  }
  if (state === 'active') {
    return (
      <span className="pulse-soft flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-brand-700 ring-2 ring-brand-500">
        <Timer size={16} />
      </span>
    )
  }
  if (state === 'waiting') {
    return (
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-50 text-sky-600 ring-2 ring-sky-200">
        <Clock size={15} />
      </span>
    )
  }
  if (state === 'skipped') {
    return (
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-400">
        <X size={15} />
      </span>
    )
  }
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-50 text-gray-300">
      <Minus size={15} />
    </span>
  )
}

export function CycleProgress({ cycle, pipes, mode, now }) {
  const running = cycle.running
  const activeIndex = cycle.currentIndex
  const activePipe = activeIndex !== null ? pipes[activeIndex] : null

  const statusPill = (() => {
    if (mode === 'MANUAL') return { tone: 'neutral', label: 'Nonaktif (mode manual)' }
    if (running && cycle.phase === 'watering')
      return { tone: 'success', label: `Menyiram ${activePipe?.label ?? ''}` }
    if (running && cycle.phase === 'pause') return { tone: 'info', label: 'Jeda antar pipa' }
    const remaining = Math.max(0, Math.ceil((cycle.nextCycleAt - now) / 1000))
    return { tone: 'warning', label: `Siklus berikutnya dalam ${remaining} dtk` }
  })()

  const progressPct =
    cycle.phase === 'watering'
      ? Math.min(100, (cycle.zoneProgress / THRESHOLDS.pipeWaterSecondsDemo) * 100)
      : 0

  const stepState = (p, i) => {
    if (running && i === activeIndex) return 'active'
    if (p.queueState === 'done') return 'done'
    if (p.queueState === 'waiting') return 'waiting'
    if (p.queueState === 'watering') return 'active'
    return 'idle'
  }

  return (
    <Card>
      <CardBody>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-forest">Progres Penyiraman Berurutan</h2>
            <p className="mt-0.5 text-sm text-ink-soft">
              Dua pipa disiram satu per satu - hanya satu valve terbuka pada satu waktu
            </p>
          </div>
          <StatusPill tone={statusPill.tone}>{statusPill.label}</StatusPill>
        </div>

        <div className="mt-5 overflow-x-auto pb-1">
          <div className="flex min-w-[480px] items-start justify-between">
            {pipes.map((p, i) => {
              const state = stepState(p, i)
              return (
                <div key={p.id} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="flex w-full items-center">
                    <StepIcon state={state} />
                    {i < pipes.length - 1 && (
                      <span
                        className={`h-0.5 flex-1 ${p.queueState === 'done' ? 'bg-brand-500' : 'bg-gray-200'}`}
                      />
                    )}
                  </div>
                  <span
                    className={`text-xs font-bold ${
                      state === 'active'
                        ? 'text-brand-700'
                        : state === 'done'
                          ? 'text-forest'
                          : 'text-ink-soft'
                    }`}
                  >
                    {p.label}
                  </span>
                  <span className="text-[10px] text-ink-soft">{p.zones.join(' · ')}</span>
                  <span className="text-[10px] text-ink-soft">
                    {p.queueState === 'done'
                      ? 'Selesai'
                      : p.queueState === 'waiting'
                        ? 'Antre'
                        : p.queueState === 'watering'
                          ? 'Menyiram'
                          : '-'}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {running && cycle.phase === 'watering' && (
          <div className="mt-4 rounded-lg bg-brand-50 px-4 py-3">
            <div className="flex items-center justify-between text-xs font-semibold text-brand-800">
              <span>
                {activePipe?.label} sedang disiram - nozel {activePipe?.zones.join(', ')} menyiram
                bersamaan (durasi demo {THRESHOLDS.pipeWaterSecondsDemo} detik)
              </span>
              <span>
                {Math.max(0, Math.ceil(THRESHOLDS.pipeWaterSecondsDemo - cycle.zoneProgress))} dtk
                lagi
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-brand-100">
              <div
                className="h-full rounded-full bg-brand-500 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {running && cycle.phase === 'pause' && (
          <p className="mt-4 rounded-lg bg-sky-50 px-4 py-3 text-xs font-medium text-sky-800">
            Jeda {THRESHOLDS.pipePauseSecondsDemo} detik sebelum pipa berikutnya - valve dalam
            kondisi tertutup.
          </p>
        )}
      </CardBody>
    </Card>
  )
}
