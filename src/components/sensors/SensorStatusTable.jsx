import { Card, CardBody } from '../common/Card'
import { StatusPill } from '../common/StatusPill'
import { SENSOR_DEFS } from '../../data/mockData'
import { formatClock } from '../../utils/format'

const TONE = { valid: 'success', stale: 'warning', error: 'danger' }
const LABEL = { valid: 'Valid', stale: 'Stale', error: 'Error' }

function latestOf(state, key) {
  const lastUpdate = state.system.lastUpdate

  if (key.startsWith('soil_')) {
    const zone = state.garden.zones.find((z) => `soil_${z.id}` === key)
    if (!zone) return { value: null, quality: 'error', ts: lastUpdate }
    return { value: zone.moisture, quality: zone.quality, ts: lastUpdate }
  }

  switch (key) {
    case 'ph':
      return { value: state.hydro.ph.value, quality: state.hydro.ph.quality, ts: lastUpdate }
    case 'tds':
      return { value: state.hydro.tds.value, quality: state.hydro.tds.quality, ts: lastUpdate }
    case 'waterTemp':
      return {
        value: state.hydro.waterTemp.value,
        quality: state.hydro.waterTemp.quality,
        ts: lastUpdate,
      }
    case 'airTemp':
      return {
        value: state.environment.airTemp.value,
        quality: state.environment.airTemp.quality,
        ts: lastUpdate,
      }
    case 'airHumidity':
      return {
        value: state.environment.airHumidity.value,
        quality: state.environment.airHumidity.quality,
        ts: lastUpdate,
      }
    case 'rain':
      return {
        value: state.garden.rain.detected ? 'Hujan' : 'Tidak hujan',
        quality: state.garden.rain.quality,
        ts: lastUpdate,
      }
    default:
      return { value: null, quality: 'error', ts: lastUpdate }
  }
}

export function SensorStatusTable({ state }) {
  return (
    <Card>
      <CardBody>
        <div className="mb-3">
          <h2 className="text-base font-semibold text-forest">Status Validitas Sensor</h2>
          <p className="mt-0.5 text-sm text-ink-soft">
            Sensor error/stale ditampilkan sebagai tidak tersedia, bukan nilai normal
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-[11px] uppercase tracking-wide text-ink-soft">
                <th className="py-2 pr-3 font-semibold">Sensor</th>
                <th className="py-2 pr-3 font-semibold">Kelompok</th>
                <th className="py-2 pr-3 font-semibold">Sumber</th>
                <th className="py-2 pr-3 font-semibold">Nilai Terbaru</th>
                <th className="py-2 pr-3 font-semibold">Satuan</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 font-semibold">Diperbarui</th>
              </tr>
            </thead>
            <tbody>
              {SENSOR_DEFS.map((def) => {
                const latest = latestOf(state, def.key)
                const invalid = latest.quality !== 'valid' || latest.value === null
                return (
                  <tr key={def.key} className="border-b border-gray-50 last:border-0">
                    <td className="py-2.5 pr-3 text-sm font-medium text-forest">{def.name}</td>
                    <td className="py-2.5 pr-3 text-xs text-ink-soft">{def.group}</td>
                    <td className="py-2.5 pr-3 text-xs text-ink-soft">{def.source}</td>
                    <td className="py-2.5 pr-3">
                      {invalid ? (
                        <span className="text-xs font-bold text-danger">Tidak tersedia</span>
                      ) : (
                        <span className="text-sm font-semibold text-forest">{latest.value}</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-ink-soft">{def.unit || '-'}</td>
                    <td className="py-2.5 pr-3">
                      <StatusPill tone={TONE[latest.quality] || 'danger'}>
                        {LABEL[latest.quality] || 'Error'}
                      </StatusPill>
                    </td>
                    <td className="py-2.5 text-xs text-ink-soft">{formatClock(latest.ts)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </CardBody>
    </Card>
  )
}
