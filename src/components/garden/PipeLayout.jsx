import { ArrowDown, Droplet, Droplets, GitMerge, Square } from 'lucide-react'
import { Card, CardBody } from '../common/Card'
import { StatusPill } from '../common/StatusPill'
import { InfoBanner } from '../common/InfoBanner'
import { Button } from '../common/Button'

function PipeColumn({ pipe, zones, flowing, readOnly, waterCheck, onWater, onStop }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3">
      <div className="flex items-center gap-2.5">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
            flowing ? 'bg-sky-100 text-sky-600' : 'bg-gray-100 text-gray-400'
          }`}
        >
          <GitMerge size={15} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-forest">
            Valve {pipe.label} (NC)
          </p>
          <p className="truncate text-[11px] text-ink-soft">{pipe.valvePin}</p>
        </div>
        <StatusPill tone={flowing ? 'success' : 'neutral'}>
          {flowing ? 'TERBUKA' : 'TERTUTUP'}
        </StatusPill>
      </div>

      <div className="relative mt-3 h-0.5 overflow-hidden rounded bg-gray-200">
        {flowing && (
          <span
            className="flow-h-dot absolute left-0 top-1/2 block h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-sky-500"
            style={{ '--flow-distance': '120px' }}
          />
        )}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {pipe.zones.map((zoneId) => {
          const zone = zones.find((z) => z.id === zoneId)
          return (
            <div
              key={zoneId}
              className={`flex flex-col items-center gap-1 rounded-lg px-1.5 py-2 text-center ${
                flowing ? 'bg-sky-50 ring-1 ring-sky-200' : 'bg-surface'
              }`}
              title={zone ? `${zone.label} - sensor ${zone.sensorId}` : zoneId}
            >
              <Droplet
                size={13}
                className={flowing ? 'text-sky-600' : 'text-gray-300'}
                fill={flowing ? 'currentColor' : 'none'}
              />
              <span
                className={`text-[11px] font-bold ${flowing ? 'text-sky-700' : 'text-ink-soft'}`}
              >
                {zoneId}
              </span>
              <span className="text-[9px] uppercase tracking-wide text-ink-soft">
                Nozel {zone?.nozzle ?? '-'}
              </span>
            </div>
          )
        })}
      </div>

      {flowing ? (
        <Button
          variant="danger"
          size="sm"
          icon={Square}
          className="mt-3 w-full"
          disabled={readOnly}
          title={readOnly ? 'Hanya Admin yang boleh mengubah kontrol' : undefined}
          onClick={onStop}
        >
          Hentikan penyiraman
        </Button>
      ) : (
        <>
          <Button
            variant="primary"
            size="sm"
            icon={Droplet}
            className="mt-3 w-full"
            disabled={readOnly || !waterCheck.allowed}
            title={
              readOnly ? 'Hanya Admin yang boleh mengubah kontrol' : waterCheck.reason || undefined
            }
            onClick={onWater}
          >
            Siram {pipe.label}
          </Button>
          {!readOnly && !waterCheck.allowed && waterCheck.reason && (
            <p className="mt-1.5 text-center text-[11px] leading-snug text-danger">
              {waterCheck.reason}
            </p>
          )}
          {readOnly && (
            <p className="mt-1.5 text-center text-[11px] leading-snug text-ink-soft">
              Hanya Admin yang boleh mengubah kontrol
            </p>
          )}
        </>
      )}
    </div>
  )
}

export function PipeLayout({
  pipes,
  zones,
  pumpOn,
  blocked,
  reason,
  readOnly = false,
  waterCheck = () => ({ allowed: true, reason: null }),
  onWater,
  onStop,
}) {
  const flowing = pumpOn && !blocked

  return (
    <Card className="h-full">
      <CardBody>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-forest">Diagram Irigasi Taman</h2>
            <p className="mt-0.5 text-sm text-ink-soft">
              Pompa taman -&gt; 2 pipa (1 valve tiap pipa) -&gt; 3 nozel per pipa
            </p>
          </div>
          <StatusPill tone={blocked ? 'danger' : flowing ? 'success' : 'neutral'}>
            {blocked ? 'Diblokir' : flowing ? 'Mengalir' : 'Berhenti'}
          </StatusPill>
        </div>

        {blocked && reason && (
          <InfoBanner tone="danger" title="Aliran dihentikan aturan keselamatan" className="mb-3">
            {reason}
          </InfoBanner>
        )}

        <div className="mx-auto flex max-w-3xl flex-col items-stretch">
          <div
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${
              blocked
                ? 'border-red-200 bg-red-50'
                : flowing
                  ? 'border-brand-300 bg-brand-50/70 shadow-sm'
                  : 'border-gray-200 bg-white'
            }`}
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                blocked
                  ? 'bg-red-100 text-danger'
                  : flowing
                    ? 'bg-brand-100 text-brand-700'
                    : 'bg-gray-100 text-gray-400'
              }`}
            >
              <Droplets size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-forest">Pompa Taman</p>
              <p className="truncate text-xs text-ink-soft">
                {blocked
                  ? 'Dinonaktifkan interlock'
                  : pumpOn
                    ? 'Menyala - menyalurkan air ke pipa'
                    : 'Berhenti - semua valve tertutup'}
              </p>
            </div>
            <StatusPill tone={blocked ? 'danger' : pumpOn ? 'success' : 'neutral'}>
              {blocked ? 'BLOCKED' : pumpOn ? 'ON' : 'OFF'}
            </StatusPill>
          </div>

          <div className="flex items-center justify-center gap-2 py-0.5">
            <div
              className={`relative h-6 w-0.5 overflow-hidden rounded ${
                flowing ? 'bg-brand-300' : 'bg-gray-200'
              }`}
            >
              {flowing && (
                <span
                  className="flow-v-dot absolute left-1/2 top-0 block h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-brand-600"
                  style={{ '--flow-distance': '18px' }}
                />
              )}
            </div>
            <ArrowDown size={13} className={flowing ? 'text-brand-600' : 'text-gray-300'} />
            <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
              menuju pipa irigasi
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {pipes.map((p) => (
              <PipeColumn
                key={p.id}
                pipe={p}
                zones={zones}
                flowing={flowing && p.valveOpen}
                readOnly={readOnly}
                waterCheck={waterCheck(p.id)}
                onWater={() => onWater?.(p.id)}
                onStop={() => onStop?.(p)}
              />
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-4 border-t border-gray-100 pt-3 text-[11px] text-ink-soft">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-sky-400" /> Pipa menyiram (3 nozel aktif)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-gray-200" /> Valve tertutup
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-red-300" /> Diblokir interlock
          </span>
        </div>
      </CardBody>
    </Card>
  )
}
