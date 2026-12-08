import { useState } from 'react'
import { Card, CardBody } from '../common/Card'
import { computeStats } from '../../utils/stats'
import { TIME_RANGES } from '../../utils/sensorHistory'

const PERIOD_KEYS = ['7d', '1m', '3m', '6m']

const fmt = (v) => (v === null || v === undefined ? '-' : v)

export function PeriodStats({ history }) {
  const [period, setPeriod] = useState('7d')

  const channels = [
    { name: 'pH Hidroponik', unit: 'pH', series: history.ph },
    { name: 'TDS Hidroponik', unit: 'ppm', series: history.tds },
    { name: 'Suhu Air', unit: '°C', series: history.waterTemp },
    { name: 'Suhu Udara', unit: '°C', series: history.airTemp },
    { name: 'Kelembapan Udara', unit: '%', series: history.airHumidity },
    ...Object.entries(history.soil).map(([id, series]) => ({
      name: `Tanah ${id}`,
      unit: '%',
      series,
    })),
  ]

  const rows = channels.map((ch) => ({
    ...ch,
    stats: computeStats(ch.series, period),
  }))

  return (
    <Card>
      <CardBody>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-forest">Statistik Periode</h2>
            <p className="mt-0.5 text-sm text-ink-soft">
              Rata-rata, minimum, dan maksimum tiap kanal pada periode terpilih
            </p>
          </div>
          <div className="inline-flex flex-wrap rounded-lg bg-gray-100 p-1" role="group" aria-label="Pilih periode statistik">
            {PERIOD_KEYS.map((key) => {
              const label = TIME_RANGES.find((r) => r.key === key)?.label
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPeriod(key)}
                  className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                    period === key
                      ? 'bg-white text-forest shadow-sm'
                      : 'text-ink-soft hover:text-forest'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-[11px] uppercase tracking-wide text-ink-soft">
                <th className="py-2 pr-3 font-semibold">Kanal</th>
                <th className="py-2 pr-3 font-semibold">Satuan</th>
                <th className="py-2 pr-3 font-semibold">Rata-rata</th>
                <th className="py-2 pr-3 font-semibold">Minimum</th>
                <th className="py-2 pr-3 font-semibold">Maksimum</th>
                <th className="py-2 font-semibold">Jumlah Titik</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.name} className="border-b border-gray-50 last:border-0">
                  <td className="py-2.5 pr-3 text-sm font-medium text-forest">{row.name}</td>
                  <td className="py-2.5 pr-3 text-xs text-ink-soft">{row.unit}</td>
                  <td className="py-2.5 pr-3 text-sm font-semibold text-forest">
                    {fmt(row.stats.avg)}
                  </td>
                  <td className="py-2.5 pr-3 text-sm text-ink-soft">{fmt(row.stats.min)}</td>
                  <td className="py-2.5 pr-3 text-sm text-ink-soft">{fmt(row.stats.max)}</td>
                  <td className="py-2.5 text-xs text-ink-soft">{row.stats.n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardBody>
    </Card>
  )
}
