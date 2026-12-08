// ============================================================
// MOCK DATA TERPUSAT (satu-satunya sumber data simulasi frontend)
// Backend / MQTT / ESP32 belum terhubung -> SEMUA data di sini DEMO.
// Ganti pengambilan data lewat folder services/ tanpa menyentuh komponen.
// ============================================================

export const SYSTEM_META = {
  name: 'Smart Agriculture',
  subtitle: 'Hydroponic NFT & Zoned Garden Sprinkler',
  deviceTarget: 'ESP32-S3 N16R8',
  firmware: 'MicroPython',
  demo: true,
}

// ------------------------------------------------------------
// AKUN DEMO - autentikasi mock frontend (bukan backend asli).
// Ganti dengan layanan auth sungguhan saat integrasi backend.
// ------------------------------------------------------------
export const AUTH_USERS = [
  { username: 'admin', password: 'admin123', name: 'Admin', role: 'ADMIN' },
  { username: 'viewer', password: 'viewer123', name: 'Viewer', role: 'VIEWER' },
]

// ------------------------------------------------------------
// AMBANG KONFIGURABEL
// Catatan: nilai di bawah bersifat konfigurabel dan BUKAN
// standar agronomi final. Sesuaikan lewat objek ini saja.
// Dipetakan dari iot/config.py agar konsisten dengan firmware.
// ------------------------------------------------------------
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
  // Durasi demo dipercepat per pipa (firmware: GARDEN_DURATION_S = 120 dtk/zona)
  pipeWaterSecondsDemo: 15,
  pipePauseSecondsDemo: 3,
  cycleIntervalMs: 150000,
  sensorTickMs: 3000,
}

// ------------------------------------------------------------
// TOPOLOGI IRIGASI TAMAN (sesuai instalasi fisik):
// 2 pipa, masing-masing 1 jalur berisi 3 nozel,
// 1 solenoid valve (normally-closed) per pipa.
// Membuka 1 pipa = ketiga nozel di pipa itu menyiram bersamaan.
// Sensor kelembapan tanah hanya 4 unit (M1-M4) dipasang di
// A1, A2, B1, B2 - zona A3 & B3 berjalan tanpa sensor.
// ------------------------------------------------------------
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

// Definisi sensor untuk tabel monitoring sensor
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

// ------------------------------------------------------------
// SNAPSHOT AWAL (kondisi simulasi saat aplikasi dibuka)
// ------------------------------------------------------------
export function createInitialSnapshot() {
  const now = Date.now()
  return {
    meta: { demo: true, generatedAt: now },
    system: {
      status: 'DEMO',
      esp32: {
        connected: false,
        label: 'Tidak terhubung',
        detail: 'Belum ada integrasi MQTT/backend',
        firmware: SYSTEM_META.firmware,
        target: SYSTEM_META.deviceTarget,
      },
      gardenMode: 'AUTO',
      lastUpdate: now,
    },
    environment: {
      airTemp: { value: 26.0, unit: '°C', quality: 'valid' },
      airHumidity: { value: 65.0, unit: '%', quality: 'valid' },
    },
    hydro: {
      ph: { value: 6.0, unit: 'pH', quality: 'valid' },
      tds: { value: 1200, unit: 'ppm', quality: 'valid' },
      waterTemp: { value: 24.0, unit: '°C', quality: 'valid' },
      reservoir: {
        levelPct: 68,
        capacityL: 60,
        levelState: 'OK',
      },
      pumpCirc: { on: true, manual: false, blocked: false, reason: null },
      pumpRefill: { on: false, blocked: false, reason: null },
      branches: {
        A: { flowLpm: 1.5, active: true },
        B: { flowLpm: 1.4, active: true },
      },
      status: 'normal',
    },
    garden: {
      toren: { levelPct: 75, levelState: 'OK' },
      rain: { detected: false, quality: 'valid' },
      pumpGarden: { on: false, blocked: false, reason: null },
      zones: ZONES.map((z) => {
        // Zona tanpa sensor (A3, B3) tidak pernah dinilai untuk penyiraman
        if (!z.sensorId) {
          return { ...z, moisture: null, quality: 'none' }
        }
        // Nilai awal per sensor: A1 kering, B1 kering (dari pipa berbeda),
        // A2 normal, B2 error periodik - supaya siklus A -> B terlihat di demo
        const initialBySensor = { M1: 32, M2: 55, M3: 37, M4: null }
        const initial = initialBySensor[z.sensorId] ?? null
        const quality = initial === null ? 'error' : 'valid'
        return {
          ...z,
          moisture: initial,
          quality,
        }
      }),
      pipes: PIPES.map((p) => ({
        id: p.id,
        label: p.label,
        valvePin: p.valvePin,
        zones: [...p.zones],
        valveOpen: false,
        queueState: 'idle',
      })),
      cycle: {
        running: false,
        phase: 'idle',
        currentIndex: null,
        zoneProgress: 0,
        pauseProgress: 0,
        startedAt: null,
        lastCycleAt: null,
        nextCycleAt: now + 20000,
      },
      manual: { pipeId: null, progress: 0 },
      schedule: SCHEDULE_WINDOWS,
    },
    alerts: [
      {
        id: 'SOIL_ERR_M4',
        level: 'danger',
        title: 'Sensor kelembapan M4 tidak valid',
        message:
          'Kelembapan tanah Garden B2 tidak tersedia (error) - zona tidak dievaluasi untuk keputusan penyiraman, tetap ikut tersiram bila Pipa B aktif.',
        ts: now,
      },
      {
        id: 'DEMO_MODE',
        level: 'info',
        title: 'Berjalan dalam mode DEMO',
        message: 'Seluruh data dan kontrol pada dashboard ini adalah simulasi frontend, bukan perangkat sungguhan.',
        ts: now,
      },
    ],
    activity: [
      { id: 'a1', ts: now, type: 'system', message: 'Dashboard dijalankan dengan data simulasi (DEMO)' },
      { id: 'a2', ts: now - 60000, type: 'sensor', message: 'Sensor kelembapan M4 dilaporkan error oleh simulasi' },
      { id: 'a3', ts: now - 180000, type: 'pump', message: 'Pompa sirkulasi hidroponik aktif (simulasi)' },
    ],
  }
}
