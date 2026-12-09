import { query } from '../db.js'
import { env } from '../config.js'
import { THRESHOLDS } from '../constants.js'
import { HttpError } from '../utils.js'

// Backend-side guard rails. The ESP32 firmware must enforce the same rules too.
// NOTE: the rules below are reasonable assumptions based on THRESHOLDS - adjust to your hardware.

const fresh = `(recorded_at > now() - ($1::int * interval '1 second')) AS fresh`

async function latestToren() {
  const {
    rows: [r],
  } = await query(
    `SELECT toren_level_pct AS pct, ${fresh} FROM garden_readings
      WHERE toren_level_pct IS NOT NULL ORDER BY recorded_at DESC LIMIT 1`,
    [env.sensorStaleSeconds],
  )
  return r ?? null
}

async function latestReservoir() {
  const {
    rows: [r],
  } = await query(
    `SELECT reservoir_level_pct AS pct, ${fresh} FROM hydro_readings
      WHERE reservoir_level_pct IS NOT NULL ORDER BY recorded_at DESC LIMIT 1`,
    [env.sensorStaleSeconds],
  )
  return r ?? null
}

// Garden water must be known (fresh reading) and not low before anything uses it.
export async function assertGardenWaterAvailable() {
  const toren = await latestToren()
  if (!toren || !toren.fresh) {
    throw new HttpError(409, 'Toren level is unknown or stale - cannot start safely')
  }
  if (toren.pct < THRESHOLDS.torenLowPct) {
    throw new HttpError(409, `Toren level too low (${toren.pct}% < ${THRESHOLDS.torenLowPct}%)`)
  }
}

export async function assertNoRunningCycle() {
  const { rowCount } = await query(`SELECT 1 FROM irrigation_cycles WHERE status = 'RUNNING' LIMIT 1`)
  if (rowCount) throw new HttpError(409, 'An irrigation cycle is already running')
}

// Turning a pump OFF is never blocked.
export async function assertCanSetPump(pump, on) {
  if (!on) return
  if (pump === 'GARDEN') return assertGardenWaterAvailable()

  if (pump === 'REFILL') {
    await assertGardenWaterAvailable() // refill draws from the toren
    const reservoir = await latestReservoir()
    if (reservoir?.fresh && reservoir.pct > THRESHOLDS.reservoirHighPct) {
      throw new HttpError(409, `Reservoir already full (${reservoir.pct}%)`)
    }
    return
  }

  if (pump === 'CIRC') {
    // Only block when we positively know the reservoir is low (dry-run protection)
    const reservoir = await latestReservoir()
    if (reservoir?.fresh && reservoir.pct < THRESHOLDS.reservoirLowPct) {
      throw new HttpError(409, `Reservoir too low for circulation pump (${reservoir.pct}%)`)
    }
  }
}
