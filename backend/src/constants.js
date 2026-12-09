// Fixed data ported from the frontend mockData.js. NOT stored in the database.

export const SYSTEM_META = {
  name: 'Smart Agriculture',
  subtitle: 'Hydroponic NFT & Zoned Garden Sprinkler',
  deviceTarget: 'ESP32-S3 N16R8',
  firmware: 'MicroPython',
  demo: false,
}

export const THRESHOLDS = {
  soilDryPct: 40,
  soilWetPct: 70,
  phOkMin: 5.5,
  phOkMax: 6.5,
  phTarget: 5.8,
  tdsOkMin: 800,
  tdsOkMax: 1600,
  tdsTarget: 1200,
  reservoirCapacityL: 60,
  reservoirLowPct: 25,
  reservoirHighPct: 90,
  refillStartPct: 55,
  torenLowPct: 25,
  torenHighPct: 90,
  airTempMin: 20,
  airTempMax: 34,
  airHumMin: 40,
  airHumMax: 90,
  waterTempMin: 18,
  waterTempMax: 30,
  pipeWaterSecondsDemo: 15,
  pipePauseSecondsDemo: 3,
  pipeWaterSeconds: 120, // firmware GARDEN_DURATION_S
  cycleIntervalMs: 150000,
  sensorTickMs: 3000,
}

export const PIPES = [
  { id: 'A', label: 'Pipa A', valvePin: 'GPIO 29', zones: ['A1', 'A2', 'A3'] },
  { id: 'B', label: 'Pipa B', valvePin: 'GPIO 30', zones: ['B1', 'B2', 'B3'] },
]

export const ZONES = [
  { id: 'A1', label: 'Garden A1', sensorId: 'M1', group: 'A', pipeId: 'A', nozzle: 1 },
  { id: 'A2', label: 'Garden A2', sensorId: 'M2', group: 'A', pipeId: 'A', nozzle: 2 },
  { id: 'A3', label: 'Garden A3', sensorId: null, group: 'A', pipeId: 'A', nozzle: 3 },
  { id: 'B1', label: 'Garden B1', sensorId: 'M3', group: 'B', pipeId: 'B', nozzle: 1 },
  { id: 'B2', label: 'Garden B2', sensorId: 'M4', group: 'B', pipeId: 'B', nozzle: 2 },
  { id: 'B3', label: 'Garden B3', sensorId: null, group: 'B', pipeId: 'B', nozzle: 3 },
]

export const SCHEDULE_WINDOWS = [
  { label: 'Pagi', start: '06:00', end: '07:00' },
  { label: 'Sore', start: '17:00', end: '18:00' },
]

export const SENSOR_DEFS = [
  { key: 'ph', name: 'pH Hidroponik', unit: 'pH', source: 'ADS1115 CH0', group: 'Hidroponik' },
  { key: 'tds', name: 'TDS Hidroponik', unit: 'ppm', source: 'ADS1115 CH1', group: 'Hidroponik' },
  { key: 'waterTemp', name: 'Suhu Air', unit: '°C', source: 'DS18B20', group: 'Hidroponik' },
  { key: 'airTemp', name: 'Suhu Udara', unit: '°C', source: 'DHT22', group: 'Lingkungan' },
  { key: 'airHumidity', name: 'Kelembapan Udara', unit: '%', source: 'DHT22', group: 'Lingkungan' },
  { key: 'rain', name: 'Sensor Hujan', unit: '', source: 'Rain DO', group: 'Lingkungan' },
  ...ZONES.filter((z) => z.sensorId).map((z) => ({
    key: `soil_${z.id}`,
    name: `Kelembapan Tanah ${z.label}`,
    unit: '%',
    source: `Sensor ${z.sensorId}`,
    group: 'Taman',
  })),
]

// Backend-only constants
export const PIPE_IDS = PIPES.map((p) => p.id)
export const PUMPS = ['CIRC', 'REFILL', 'GARDEN']
export const PUMP_LABELS = { CIRC: 'sirkulasi hidroponik', REFILL: 'refill', GARDEN: 'taman' }
export const DEFAULT_PIPE_SECONDS = THRESHOLDS.pipeWaterSeconds
