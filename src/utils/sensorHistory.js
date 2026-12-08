// Generator riwayat sensor deterministik (seed) untuk grafik.
// Resolusi majemuk: 2 menit (1 jam terakhir), 5 menit (6 jam),
// 15 menit (24 jam), 1 jam (7 hari).

function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

function buildTimestamps(now) {
  const stamps = new Set()
  const addRange = (startMs, endMs, stepMs) => {
    for (let t = startMs; t <= endMs; t += stepMs) stamps.add(Math.floor(t / stepMs) * stepMs)
  }
  // Resolusi panjang: 180 hari (harian) -> 7 hari (per jam) -> 24 jam (15 mnt)
  // -> 6 jam (5 mnt) -> 1 jam (2 mnt)
  addRange(now - 180 * DAY, now - 7 * DAY, DAY)
  addRange(now - 7 * DAY, now, HOUR)
  addRange(now - 24 * HOUR, now, 15 * MINUTE)
  addRange(now - 6 * HOUR, now, 5 * MINUTE)
  addRange(now - 60 * MINUTE, now, 2 * MINUTE)
  return Array.from(stamps).sort((a, b) => a - b)
}

// Buat seri nilai: fluktuasi acak terbatas + gelombang lambat di sekitar baseline
function buildSeries(timestamps, baseline, amplitude, seed, { min, max } = {}) {
  const rand = mulberry32(seed)
  let drift = 0
  return timestamps.map((t, i) => {
    drift = drift * 0.94 + (rand() - 0.5) * amplitude * 0.6
    const wave = Math.sin(i / 18 + seed) * amplitude * 0.5
    let v = baseline + drift + wave
    if (min !== undefined) v = Math.max(min, v)
    if (max !== undefined) v = Math.max(min ?? -Infinity, Math.min(max, v))
    return { t, v: Math.round(v * 10) / 10 }
  })
}

export function generateHistory(now = Date.now()) {
  const timestamps = buildTimestamps(now)

  return {
    ph: buildSeries(timestamps, 5.9, 0.18, 11, { min: 5.2, max: 6.8 }),
    tds: buildSeries(timestamps, 1180, 60, 22, { min: 850, max: 1550 }),
    waterTemp: buildSeries(timestamps, 24, 0.7, 33, { min: 21, max: 28 }),
    airTemp: buildSeries(timestamps, 26, 1.4, 44, { min: 22, max: 33 }),
    airHumidity: buildSeries(timestamps, 65, 3.5, 55, { min: 45, max: 85 }),
    soil: {
      A1: buildSeries(timestamps, 46, 2.2, 61, { min: 25, max: 80 }),
      A2: buildSeries(timestamps, 55, 2.0, 62, { min: 30, max: 82 }),
      B1: buildSeries(timestamps, 60, 1.8, 64, { min: 32, max: 85 }),
      B2: buildSeries(timestamps, 44, 2.2, 65, { min: 25, max: 78 }),
    },
  }
}

export const TIME_RANGES = [
  { key: '7d', label: '7 Hari', ms: 7 * DAY },
  { key: '1m', label: '1 Bulan', ms: 30 * DAY },
  { key: '3m', label: '3 Bulan', ms: 90 * DAY },
  { key: '6m', label: '6 Bulan', ms: 180 * DAY },
]

export function filterRange(series, rangeKey) {
  const range = TIME_RANGES.find((r) => r.key === rangeKey) || TIME_RANGES[0]
  const since = Date.now() - range.ms
  return series.filter((p) => p.t >= since)
}
