// Statistik ringkasan per periode (rata-rata / min / maks / jumlah titik)
import { TIME_RANGES } from './sensorHistory'

const r1 = (v) => Math.round(v * 10) / 10

export function computeStats(series, rangeKey) {
  const range = TIME_RANGES.find((r) => r.key === rangeKey) || TIME_RANGES[0]
  const since = Date.now() - range.ms
  const values = series.filter((p) => p.t >= since).map((p) => p.v)

  if (values.length === 0) return { avg: null, min: null, max: null, n: 0 }

  const sum = values.reduce((acc, v) => acc + v, 0)
  return {
    avg: r1(sum / values.length),
    min: Math.min(...values),
    max: Math.max(...values),
    n: values.length,
  }
}
