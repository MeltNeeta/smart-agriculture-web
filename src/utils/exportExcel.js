// ============================================================
// EKSPOR DATA SEMUA KE EXCEL (.xlsx multi-sheet)
// Membaca snapshot state + riwayat dari useSystem() dan
// menghasilkan satu file unduhan lewat SheetJS (xlsx).
// ============================================================
import * as XLSX from 'xlsx'
import { SENSOR_DEFS, SCHEDULE_WINDOWS, THRESHOLDS } from '../data/mockData'

const fmtTime = (ts) =>
  new Date(ts).toLocaleString('id-ID', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

const qualityLabel = (q) =>
  q === 'valid' ? 'Valid' : q === 'stale' ? 'Stale' : q === 'none' ? 'Tanpa sensor' : 'Error'

function latestOf(state, key) {
  const ts = state.system.lastUpdate
  if (key.startsWith('soil_')) {
    const zone = state.garden.zones.find((z) => `soil_${z.id}` === key)
    if (!zone) return { value: null, quality: 'error', ts }
    return { value: zone.moisture, quality: zone.quality, ts }
  }
  const map = {
    ph: state.hydro.ph,
    tds: state.hydro.tds,
    waterTemp: state.hydro.waterTemp,
    airTemp: state.environment.airTemp,
    airHumidity: state.environment.airHumidity,
    rain: {
      value: state.garden.rain.detected ? 'Hujan' : 'Tidak hujan',
      quality: state.garden.rain.quality,
    },
  }
  const hit = map[key]
  return hit ? { value: hit.value, quality: hit.quality, ts } : { value: null, quality: 'error', ts }
}

function sheetRows(state) {
  const { hydro, environment: env, garden, system, alerts, activity } = state

  // 1. Ringkasan (key-value)
  const ringkasan = [
    ['Komponen', 'Nilai', 'Satuan', 'Status'],
    ['Waktu ekspor', fmtTime(Date.now()), '', ''],
    ['Status sistem', system.status, '', ''],
    ['Mode taman', system.gardenMode, '', ''],
    ['Suhu udara', env.airTemp.value, '°C', qualityLabel(env.airTemp.quality)],
    ['Kelembapan udara', env.airHumidity.value, '%', qualityLabel(env.airHumidity.quality)],
    ['Suhu air', hydro.waterTemp.value, '°C', qualityLabel(hydro.waterTemp.quality)],
    ['pH', hydro.ph.value, 'pH', qualityLabel(hydro.ph.quality)],
    ['TDS', hydro.tds.value, 'ppm', qualityLabel(hydro.tds.quality)],
    [
      'Reservoir nutrisi',
      hydro.reservoir.levelPct,
      '%',
      `${hydro.reservoir.levelState} (${((hydro.reservoir.levelPct / 100) * hydro.reservoir.capacityL).toFixed(1)} / ${hydro.reservoir.capacityL} L)`,
    ],
    ['Toren air bersih', garden.toren.levelPct, '%', garden.toren.levelState],
    [
      'Pompa sirkulasi',
      hydro.pumpCirc.on ? 'ON' : 'OFF',
      '',
      hydro.pumpCirc.blocked ? `Diblokir: ${hydro.pumpCirc.reason || '-'}` : 'Normal',
    ],
    [
      'Pompa refill',
      hydro.pumpRefill.on ? 'ON' : 'OFF',
      '',
      hydro.pumpRefill.blocked ? `Diblokir: ${hydro.pumpRefill.reason || '-'}` : 'Normal',
    ],
    [
      'Pompa taman',
      garden.pumpGarden.on ? 'ON' : 'OFF',
      '',
      garden.pumpGarden.blocked ? `Diblokir: ${garden.pumpGarden.reason || '-'}` : 'Normal',
    ],
    [
      'Sensor hujan',
      garden.rain.detected ? 'Hujan' : 'Tidak hujan',
      '',
      qualityLabel(garden.rain.quality),
    ],
    ['Siklus penyiraman', garden.cycle.running ? 'Berjalan' : 'Berhenti', '', garden.cycle.phase],
    ...garden.pipes.map((p) => [
      `Valve ${p.label}`,
      p.valveOpen ? 'TERBUKA' : 'TERTUTUP',
      '',
      `Nozel ${p.zones.join(', ')}`,
    ]),
    ...SCHEDULE_WINDOWS.map((w) => [`Jadwal ${w.label}`, `${w.start}-${w.end}`, '', '']),
    ['Ambang kering / basah', `${THRESHOLDS.soilDryPct} / ${THRESHOLDS.soilWetPct}`, '%', 'Konfigurabel'],
  ]

  // 2. Status sensor terkini
  const statusSensor = [
    ['Sensor', 'Kelompok', 'Sumber', 'Nilai Terbaru', 'Satuan', 'Status', 'Diperbarui'],
    ...SENSOR_DEFS.map((def) => {
      const latest = latestOf(state, def.key)
      return [
        def.name,
        def.group,
        def.source,
        latest.quality === 'valid' ? latest.value : 'Tidak tersedia',
        def.unit || '',
        qualityLabel(latest.quality),
        fmtTime(latest.ts),
      ]
    }),
  ]

  // 3. Zona & pipa
  const zonaPipa = [
    ['Zona', 'Label', 'Sensor', 'Pipa', 'Nozel', 'Kelembapan (%)', 'Status sensor'],
    ...garden.zones.map((z) => [
      z.id,
      z.label,
      z.sensorId || '-',
      z.pipeId,
      z.nozzle,
      z.quality === 'valid' ? z.moisture : '',
      qualityLabel(z.quality),
    ]),
    [],
    ['Pipa', 'Valve', 'Pin', 'Nozel', 'Status'],
    ...garden.pipes.map((p) => [
      p.label,
      'Solenoid NC',
      p.valvePin,
      p.zones.join(', '),
      p.valveOpen ? 'TERBUKA' : 'TERTUTUP',
    ]),
  ]

  // 4. Alerts
  const alertsRows = [
    ['Waktu', 'Level', 'Judul', 'Pesan'],
    ...alerts.map((a) => [fmtTime(a.ts), a.level.toUpperCase(), a.title, a.message]),
  ]

  // 5. Aktivitas
  const aktivitasRows = [
    ['Waktu', 'Tipe', 'Pesan'],
    ...activity.map((a) => [fmtTime(a.ts), a.type, a.message]),
  ]

  return { ringkasan, statusSensor, zonaPipa, alertsRows, aktivitasRows }
}

function historyRows(history) {
  const channels = [
    ['pH', history.ph],
    ['TDS (ppm)', history.tds],
    ['Suhu Air (°C)', history.waterTemp],
    ['Suhu Udara (°C)', history.airTemp],
    ['Kelembapan Udara (%)', history.airHumidity],
    ...Object.entries(history.soil).map(([id, s]) => [`Tanah ${id} (%)`, s]),
  ]

  const timeSet = new Set()
  const maps = channels.map(([, series]) => {
    const m = new Map(series.map((p) => [p.t, p.v]))
    series.forEach((p) => timeSet.add(p.t))
    return m
  })

  const times = Array.from(timeSet).sort((a, b) => a - b)
  const header = ['Waktu', ...channels.map(([name]) => name)]
  const rows = times.map((t) => [fmtTime(t), ...maps.map((m) => m.get(t) ?? '')])
  return [header, ...rows]
}

export function exportWorkbook(state, history) {
  const wb = XLSX.utils.book_new()
  const sheets = sheetRows(state)

  const add = (name, rows, cols) => {
    const ws = XLSX.utils.aoa_to_sheet(rows)
    if (cols) ws['!cols'] = cols.map((w) => ({ wch: w }))
    XLSX.utils.book_append_sheet(wb, ws, name)
  }

  add('Ringkasan', sheets.ringkasan, [24, 22, 10, 40])
  add('Status Sensor', sheets.statusSensor, [26, 14, 14, 16, 10, 14, 20])
  add('Riwayat Sensor', historyRows(history), [20, 10, 12, 14, 14, 18, 12, 12, 12, 12])
  add('Zona & Pipa', sheets.zonaPipa, [10, 16, 10, 8, 10, 18, 16])
  add('Alerts', sheets.alertsRows, [20, 10, 36, 70])
  add('Aktivitas', sheets.aktivitasRows, [20, 12, 70])

  const date = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(wb, `smart-agriculture-${date}.xlsx`)
}
