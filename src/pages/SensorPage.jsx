import { useMemo, useState } from 'react'
import { Activity } from 'lucide-react'
import { SectionHeader } from '../components/common/SectionHeader'
import { InfoBanner } from '../components/common/InfoBanner'
import { TimeFilter } from '../components/sensors/TimeFilter'
import { SensorChart } from '../components/sensors/SensorChart'
import { SensorStatusTable } from '../components/sensors/SensorStatusTable'
import { PeriodStats } from '../components/sensors/PeriodStats'
import { useSystem } from '../hooks/systemContext'
import { THRESHOLDS, ZONES } from '../data/mockData'
import { filterRange, TIME_RANGES } from '../utils/sensorHistory'

const SOIL_COLORS = {
  A1: '#16a34a',
  A2: '#0ea5e9',
  B1: '#8b5cf6',
  B2: '#f43f5e',
}

function mergeSoilSeries(soilHistory, range) {
  const maps = {}
  const times = new Set()
  for (const id of Object.keys(soilHistory)) {
    const filtered = filterRange(soilHistory[id], range)
    const map = new Map(filtered.map((p) => [p.t, p.v]))
    maps[id] = map
    filtered.forEach((p) => times.add(p.t))
  }
  return Array.from(times)
    .sort((a, b) => a - b)
    .map((t) => {
      const row = { t }
      for (const id of Object.keys(maps)) row[id] = maps[id].get(t) ?? null
      return row
    })
}

export function SensorPage() {
  const { state, history } = useSystem()
  const [range, setRange] = useState('7d')

  const { hydro, environment: env } = state

  const soilData = useMemo(
    () => (history ? mergeSoilSeries(history.soil, range) : []),
    [history, range],
  )

  const sensorZones = ZONES.filter((z) => z.sensorId)
  const soilLines = sensorZones.map((z) => ({
    key: z.id,
    name: z.id,
    color: SOIL_COLORS[z.id],
  }))

  return (
    <div className="flex flex-col gap-6">
      <InfoBanner tone="info" title="Data simulasi (DEMO)">
        Seluruh grafik memakai data simulasi frontend dengan pembaruan berkala - bukan hasil
        pengukuran sensor sungguhan. Filter waktu mengatur rentang tampilan grafik.
      </InfoBanner>

      <section>
        <SectionHeader
          title="Grafik Sensor"
          subtitle={`Rentang tampilan: ${
            TIME_RANGES.find((r) => r.key === range)?.label ?? '-'
          } terakhir`}
          action={<TimeFilter value={range} onChange={setRange} />}
        />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <SensorChart
            title="pH Hidroponik"
            unit="pH"
            type="area"
            range={range}
            data={filterRange(history.ph, range)}
            lines={[{ key: 'v', name: 'pH', color: '#16a34a' }]}
            latest={hydro.ph.value === null ? null : hydro.ph.value.toFixed(1)}
            quality={hydro.ph.quality}
            note={`Rentang konfigurabel ${THRESHOLDS.phOkMin}-${THRESHOLDS.phOkMax} pH`}
            refLines={[
              { value: THRESHOLDS.phOkMin, color: '#f59e0b', label: 'min' },
              { value: THRESHOLDS.phOkMax, color: '#f59e0b', label: 'max' },
            ]}
          />

          <SensorChart
            title="TDS Hidroponik"
            unit="ppm"
            range={range}
            data={filterRange(history.tds, range)}
            lines={[{ key: 'v', name: 'TDS', color: '#0ea5e9' }]}
            latest={hydro.tds.value}
            quality={hydro.tds.quality}
            note={`Rentang konfigurabel ${THRESHOLDS.tdsOkMin}-${THRESHOLDS.tdsOkMax} ppm`}
            refLines={[
              { value: THRESHOLDS.tdsOkMin, color: '#f59e0b', label: 'min' },
              { value: THRESHOLDS.tdsOkMax, color: '#f59e0b', label: 'max' },
            ]}
          />

          <SensorChart
            title="Suhu Air"
            unit="°C"
            range={range}
            data={filterRange(history.waterTemp, range)}
            lines={[{ key: 'v', name: 'Suhu air', color: '#8b5cf6' }]}
            latest={hydro.waterTemp.value}
            quality={hydro.waterTemp.quality}
            note={`Rentang konfigurabel ${THRESHOLDS.waterTempMin}-${THRESHOLDS.waterTempMax} °C`}
            refLines={[
              { value: THRESHOLDS.waterTempMin, color: '#f59e0b', label: 'min' },
              { value: THRESHOLDS.waterTempMax, color: '#f59e0b', label: 'max' },
            ]}
          />

          <SensorChart
            title="Suhu Udara"
            unit="°C"
            range={range}
            data={filterRange(history.airTemp, range)}
            lines={[{ key: 'v', name: 'Suhu udara', color: '#f59e0b' }]}
            latest={env.airTemp.value}
            quality={env.airTemp.quality}
            note={`Rentang konfigurabel ${THRESHOLDS.airTempMin}-${THRESHOLDS.airTempMax} °C`}
          />

          <SensorChart
            title="Kelembapan Udara"
            unit="%"
            type="area"
            range={range}
            data={filterRange(history.airHumidity, range)}
            lines={[{ key: 'v', name: 'Kelembapan', color: '#14b8a6' }]}
            latest={env.airHumidity.value}
            quality={env.airHumidity.quality}
            note={`Rentang konfigurabel ${THRESHOLDS.airHumMin}-${THRESHOLDS.airHumMax} %`}
            span="md:col-span-2 xl:col-span-1"
          />

          <SensorChart
            title="Kelembapan Tanah 4 Sensor"
            unit="%"
            range={range}
            data={soilData}
            lines={soilLines}
            latest={null}
            quality={
              sensorZones.every((z) => z.quality === 'valid')
                ? 'valid'
                : sensorZones.some((z) => z.quality === 'error')
                  ? 'error'
                  : 'stale'
            }
            note="Garis berwarna = per zona bersensor (A1, A2, B1, B2). Zona A3 & B3 tidak memiliki sensor tanah."
            span="md:col-span-2 xl:col-span-3"
            height={260}
            refLines={[
              { value: THRESHOLDS.soilDryPct, color: '#f59e0b', label: 'kering' },
              { value: THRESHOLDS.soilWetPct, color: '#0ea5e9', label: 'basah' },
            ]}
          />
        </div>
      </section>

      <section>
        <SectionHeader
          title="Statistik Periode"
          subtitle="Rekap rata-rata / min / maks per periode - 7 hari, 1, 3, dan 6 bulan"
        />
        <PeriodStats history={history} />
      </section>

      <section>
        <SectionHeader
          title="Detail Sensor"
          subtitle="Nilai terbaru, satuan, dan status validitas tiap sensor"
          action={
            <span className="flex items-center gap-1.5 text-xs text-ink-soft">
              <Activity size={14} className="text-brand-600" />
              Diperbarui berkala (simulasi)
            </span>
          }
        />
        <SensorStatusTable state={state} />
      </section>
    </div>
  )
}
