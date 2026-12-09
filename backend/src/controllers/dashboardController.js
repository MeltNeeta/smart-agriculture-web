import { pool } from '../db.js'
import { SYSTEM_META, THRESHOLDS, PIPES, ZONES, SCHEDULE_WINDOWS, SENSOR_DEFS } from '../constants.js'
import { asyncHandler } from '../utils.js'
import { buildSnapshot } from '../services/snapshotService.js'
import { describeDevice, fetchSystemState } from '../services/deviceService.js'

// GET /api/snapshot - full current state (same shape as the frontend mock snapshot)
export const getSnapshot = asyncHandler(async (_req, res) => {
  res.json(await buildSnapshot())
})

// GET /api/config - fixed data the frontend needs (thresholds, zones, pipes, ...)
export const getConfig = (_req, res) => {
  res.json({
    meta: SYSTEM_META,
    thresholds: THRESHOLDS,
    pipes: PIPES,
    zones: ZONES,
    schedule: SCHEDULE_WINDOWS,
    sensors: SENSOR_DEFS,
  })
}

// GET /api/health - public; for uptime monitors
export const getHealth = asyncHandler(async (_req, res) => {
  let db = false
  try {
    await pool.query('SELECT 1')
    db = true
  } catch {
    /* reported below */
  }
  const esp32 = db ? describeDevice(await fetchSystemState()) : null
  res.status(db ? 200 : 503).json({ ok: db, db, esp32, time: new Date().toISOString() })
})
