import { THRESHOLDS, ZONES } from '../constants.js'
import { HttpError, isObj } from '../utils.js'
import { evaluateReadings } from './alertService.js'

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null)

// Normalises { value, quality } from the device. Out-of-range or missing values
// become NULL + quality 'error' so one bad sensor never rejects a whole batch.
function sensor(input, { min = -Infinity, max = Infinity } = {}) {
  if (input === undefined || input === null) return { value: null, quality: 'none' }
  if (input.quality === 'none') return { value: null, quality: 'none' }
  let value = num(input.value)
  if (value !== null && (value < min || value > max)) value = null
  if (value === null || input.quality === 'error') return { value: null, quality: 'error' }
  return { value, quality: 'valid' }
}

function levelState(pct, low, high) {
  if (pct === null) return null
  if (pct < low) return 'LOW'
  if (pct > high) return 'HIGH'
  return 'OK'
}

const outside = (v, min, max) => v !== null && (v < min || v > max)

// Server-side timestamps are used on purpose: the ESP clock may not be NTP-synced.
export async function ingestReadings(db, body) {
  if (!isObj(body)) throw new HttpError(400, 'Body must be a JSON object')
  const { environment: e, hydro: h, garden: g } = body
  if (!isObj(e) && !isObj(h) && !isObj(g)) {
    throw new HttpError(400, 'Body must contain at least one of: environment, hydro, garden')
  }

  const stored = { environment: 0, hydro: 0, branches: 0, garden: 0, soil: 0 }
  const ignoredZones = []
  const normalized = {}

  if (isObj(e)) {
    const airTemp = sensor(e.airTemp, { min: -40, max: 80 })
    const airHum = sensor(e.airHumidity, { min: 0, max: 100 })
    await db.query(
      `INSERT INTO environment_readings (air_temp, air_temp_quality, air_humidity, air_humidity_quality)
       VALUES ($1, $2, $3, $4)`,
      [airTemp.value, airTemp.quality, airHum.value, airHum.quality],
    )
    stored.environment = 1
  }

  if (isObj(h)) {
    const ph = sensor(h.ph, { min: 0, max: 14 })
    const tds = sensor(h.tds, { min: 0, max: 10000 })
    const waterTemp = sensor(h.waterTemp, { min: -10, max: 100 })
    const reservoirPct = sensor({ value: h.reservoir?.levelPct }, { min: 0, max: 100 }).value
    const reservoirState = levelState(reservoirPct, THRESHOLDS.reservoirLowPct, THRESHOLDS.reservoirHighPct)

    const warn =
      [ph, tds, waterTemp].some((s) => s.quality === 'error') ||
      (reservoirState !== null && reservoirState !== 'OK') ||
      outside(ph.value, THRESHOLDS.phOkMin, THRESHOLDS.phOkMax) ||
      outside(tds.value, THRESHOLDS.tdsOkMin, THRESHOLDS.tdsOkMax)
    const status = typeof h.status === 'string' && h.status.length <= 30 ? h.status : warn ? 'warning' : 'normal'

    await db.query(
      `INSERT INTO hydro_readings
         (ph, ph_quality, tds_ppm, tds_quality, water_temp, water_temp_quality,
          reservoir_level_pct, reservoir_level_state, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [ph.value, ph.quality, tds.value, tds.quality, waterTemp.value, waterTemp.quality, reservoirPct, reservoirState, status],
    )
    stored.hydro = 1

    for (const id of ['A', 'B']) {
      const b = h.branches?.[id]
      if (!isObj(b)) continue
      await db.query(
        'INSERT INTO hydro_branch_readings (branch_id, flow_lpm, active) VALUES ($1, $2, $3)',
        [id, sensor({ value: b.flowLpm }, { min: 0, max: 1000 }).value, b.active === true],
      )
      stored.branches += 1
    }
    normalized.hydro = { phQuality: ph.quality, tdsQuality: tds.quality, reservoirState }
  }

  if (isObj(g)) {
    if (isObj(g.toren) || isObj(g.rain)) {
      const torenPct = sensor({ value: g.toren?.levelPct }, { min: 0, max: 100 }).value
      const torenState = levelState(torenPct, THRESHOLDS.torenLowPct, THRESHOLDS.torenHighPct)
      const rainDetected = typeof g.rain?.detected === 'boolean' ? g.rain.detected : null
      const rainQuality = !isObj(g.rain) ? 'none' : rainDetected === null || g.rain.quality === 'error' ? 'error' : 'valid'
      await db.query(
        `INSERT INTO garden_readings (toren_level_pct, toren_level_state, rain_detected, rain_quality)
         VALUES ($1, $2, $3, $4)`,
        [torenPct, torenState, rainDetected, rainQuality],
      )
      stored.garden = 1
      normalized.garden = { torenState }
    }

    if (Array.isArray(g.zones)) {
      normalized.soil = []
      for (const z of g.zones) {
        const zone = ZONES.find((x) => x.id === z?.id)
        if (!zone || !zone.sensorId) {
          ignoredZones.push(z?.id ?? null) // e.g. A3/B3 have no sensor
          continue
        }
        const s = sensor({ value: z.moisture, quality: z.quality }, { min: 0, max: 100 })
        const quality = s.quality === 'valid' ? 'valid' : 'error' // soil only allows valid/error
        await db.query(
          `INSERT INTO soil_moisture_readings (zone_id, sensor_id, moisture_pct, quality)
           VALUES ($1, $2, $3, $4)`,
          [zone.id, zone.sensorId, s.value, quality],
        )
        stored.soil += 1
        normalized.soil.push({ sensorId: zone.sensorId, zoneLabel: zone.label, quality })
      }
    }
  }

  await evaluateReadings(db, normalized)
  return { stored, ignoredZones }
}
