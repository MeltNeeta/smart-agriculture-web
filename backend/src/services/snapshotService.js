import { query } from '../db.js'
import { SYSTEM_META, THRESHOLDS, PIPES, ZONES, SCHEDULE_WINDOWS } from '../constants.js'
import { toMs } from '../utils.js'
import { describeDevice, fetchSystemState } from './deviceService.js'

const sensor = (value, unit, quality) => ({ value: value ?? null, unit, quality: quality ?? 'none' })
const clamp01 = (n) => Math.min(1, Math.max(0, n))

function pumpState(row, withManual = false) {
  const base = { on: row?.is_on ?? false, blocked: row?.is_blocked ?? false, reason: row?.block_reason ?? null }
  return withManual ? { on: base.on, manual: row?.is_manual ?? false, blocked: base.blocked, reason: base.reason } : base
}

// Builds the same shape as createInitialSnapshot() in the frontend mockData.js,
// so the frontend can swap its mock source for GET /api/snapshot unchanged.
export async function buildSnapshot() {
  const [sys, env, hydro, branches, garden, soil, pumps, cycle, runs, last, alerts, activity] = await Promise.all([
    fetchSystemState(),
    query('SELECT * FROM environment_readings ORDER BY recorded_at DESC LIMIT 1'),
    query('SELECT * FROM hydro_readings ORDER BY recorded_at DESC LIMIT 1'),
    query('SELECT DISTINCT ON (branch_id) * FROM hydro_branch_readings ORDER BY branch_id, recorded_at DESC'),
    query('SELECT * FROM garden_readings ORDER BY recorded_at DESC LIMIT 1'),
    query('SELECT DISTINCT ON (zone_id) * FROM soil_moisture_readings ORDER BY zone_id, recorded_at DESC'),
    query('SELECT DISTINCT ON (pump) * FROM pump_state_log ORDER BY pump, recorded_at DESC, id DESC'),
    query(`SELECT * FROM irrigation_cycles WHERE status = 'RUNNING' LIMIT 1`),
    query(
      `SELECT r.* FROM irrigation_pipe_runs r
         JOIN irrigation_cycles c ON c.id = r.cycle_id
        WHERE c.status = 'RUNNING' ORDER BY r.sequence_no`,
    ),
    query('SELECT max(started_at) AS last_started FROM irrigation_cycles'),
    query('SELECT * FROM alerts WHERE resolved_at IS NULL ORDER BY created_at DESC'),
    query('SELECT * FROM activity_log ORDER BY ts DESC, id DESC LIMIT 20'),
  ])

  const now = Date.now()
  const device = describeDevice(sys)
  const e = env.rows[0]
  const h = hydro.rows[0]
  const g = garden.rows[0]
  const pump = Object.fromEntries(pumps.rows.map((r) => [r.pump, r]))
  const branch = Object.fromEntries(branches.rows.map((r) => [r.branch_id, r]))
  const soilBy = Object.fromEntries(soil.rows.map((r) => [r.zone_id, r]))
  const branchOut = (id) => ({ flowLpm: branch[id]?.flow_lpm ?? null, active: branch[id]?.active ?? false })

  // --- irrigation cycle ---------------------------------------------------
  const running = cycle.rows[0] ?? null
  const activeRun = runs.rows.find((r) => r.status === 'RUNNING') ?? null
  const plannedMs = activeRun?.planned_duration_s ? activeRun.planned_duration_s * 1000 : null
  const zoneProgress =
    activeRun && plannedMs ? clamp01((now - new Date(activeRun.started_at).getTime()) / plannedMs) : 0
  const lastStarted = last.rows[0]?.last_started ?? null

  const queueState = (run) => (run?.status === 'RUNNING' ? 'running' : run?.status === 'QUEUED' ? 'queued' : 'idle')

  return {
    meta: { demo: false, generatedAt: now },
    system: {
      status: device.connected ? 'ONLINE' : 'OFFLINE',
      esp32: {
        connected: device.connected,
        label: device.label,
        detail: device.detail,
        lastSeenAt: device.lastSeenAt,
        firmware: SYSTEM_META.firmware,
        target: SYSTEM_META.deviceTarget,
      },
      gardenMode: sys?.garden_mode ?? 'AUTO',
      lastUpdate: toMs(sys?.updated_at) ?? now,
    },
    environment: {
      airTemp: sensor(e?.air_temp, '°C', e?.air_temp_quality),
      airHumidity: sensor(e?.air_humidity, '%', e?.air_humidity_quality),
    },
    hydro: {
      ph: sensor(h?.ph, 'pH', h?.ph_quality),
      tds: sensor(h?.tds_ppm, 'ppm', h?.tds_quality),
      waterTemp: sensor(h?.water_temp, '°C', h?.water_temp_quality),
      reservoir: {
        levelPct: h?.reservoir_level_pct ?? null,
        capacityL: THRESHOLDS.reservoirCapacityL,
        levelState: h?.reservoir_level_state ?? null,
      },
      pumpCirc: pumpState(pump.CIRC, true),
      pumpRefill: pumpState(pump.REFILL),
      branches: { A: branchOut('A'), B: branchOut('B') },
      status: h?.status ?? 'unknown',
    },
    garden: {
      toren: { levelPct: g?.toren_level_pct ?? null, levelState: g?.toren_level_state ?? null },
      rain: { detected: g?.rain_detected ?? false, quality: g?.rain_quality ?? 'none' },
      pumpGarden: pumpState(pump.GARDEN),
      zones: ZONES.map((z) => {
        if (!z.sensorId) return { ...z, moisture: null, quality: 'none' }
        const r = soilBy[z.id]
        return { ...z, moisture: r?.moisture_pct ?? null, quality: r?.quality ?? 'none' }
      }),
      pipes: PIPES.map((p) => {
        const run = runs.rows.find((r) => r.pipe_id === p.id && ['RUNNING', 'QUEUED'].includes(r.status))
        return {
          id: p.id,
          label: p.label,
          valvePin: p.valvePin,
          zones: [...p.zones],
          valveOpen: run?.status === 'RUNNING',
          queueState: queueState(run),
        }
      }),
      cycle: {
        running: Boolean(running),
        phase: !running ? 'idle' : activeRun ? 'watering' : 'pause',
        currentIndex: activeRun?.sequence_no ?? null,
        zoneProgress,
        pauseProgress: 0, // not tracked by the backend
        startedAt: toMs(running?.started_at),
        lastCycleAt: toMs(lastStarted),
        nextCycleAt: lastStarted ? toMs(lastStarted) + THRESHOLDS.cycleIntervalMs : null,
      },
      manual:
        running?.trigger_type === 'MANUAL'
          ? { pipeId: runs.rows[0]?.pipe_id ?? null, progress: zoneProgress }
          : { pipeId: null, progress: 0 },
      schedule: SCHEDULE_WINDOWS,
    },
    alerts: alerts.rows.map((a) => ({
      id: a.code,
      alertId: a.id,
      level: a.level,
      title: a.title,
      message: a.message,
      ts: toMs(a.created_at),
      acknowledged: a.acknowledged_at !== null,
    })),
    activity: activity.rows.map((a) => ({ id: String(a.id), ts: toMs(a.ts), type: a.type, message: a.message })),
  }
}
