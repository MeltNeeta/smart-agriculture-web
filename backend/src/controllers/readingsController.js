import { query } from '../db.js'
import { SENSOR_DEFS, ZONES } from '../constants.js'
import { HttpError, asyncHandler, parseDate } from '../utils.js'

// Whitelist: sensor key -> table / column / extra filter. Column names are never taken from user input.
const SOURCES = {
  ph: { table: 'hydro_readings', col: 'ph' },
  tds: { table: 'hydro_readings', col: 'tds_ppm' },
  waterTemp: { table: 'hydro_readings', col: 'water_temp' },
  reservoir: { table: 'hydro_readings', col: 'reservoir_level_pct', unit: '%' },
  airTemp: { table: 'environment_readings', col: 'air_temp' },
  airHumidity: { table: 'environment_readings', col: 'air_humidity' },
  toren: { table: 'garden_readings', col: 'toren_level_pct', unit: '%' },
  rain: { table: 'garden_readings', col: 'rain_detected::int', unit: '' },
  ...Object.fromEntries(
    ZONES.filter((z) => z.sensorId).map((z) => [
      `soil_${z.id}`,
      { table: 'soil_moisture_readings', col: 'moisture_pct', where: 'zone_id', whereValue: z.id },
    ]),
  ),
}

const INTERVALS = { '1m': '1 minute', '5m': '5 minutes', '15m': '15 minutes', '1h': '1 hour', '1d': '1 day' }
const MAX_POINTS = 5000
const HOUR = 3600 * 1000

function autoInterval(spanMs) {
  if (spanMs <= HOUR) return 'raw'
  if (spanMs <= 6 * HOUR) return '1m'
  if (spanMs <= 48 * HOUR) return '5m'
  if (spanMs <= 14 * 24 * HOUR) return '1h'
  return '1d'
}

// GET /api/readings/history?sensor=ph&from=<iso|ms>&to=<iso|ms>&interval=raw|1m|5m|15m|1h|1d
// Defaults: last hour, interval chosen from the time span. Bucketed intervals return avg/min/max.
export const getHistory = asyncHandler(async (req, res) => {
  const key = String(req.query.sensor ?? '')
  const source = SOURCES[key]
  if (!source) throw new HttpError(400, `sensor must be one of: ${Object.keys(SOURCES).join(', ')}`)

  const to = parseDate(req.query.to, 'to', new Date())
  const from = parseDate(req.query.from, 'from', new Date(to.getTime() - HOUR))
  const span = to.getTime() - from.getTime()
  if (span <= 0) throw new HttpError(400, 'from must be earlier than to')
  if (span > 31 * 24 * HOUR) throw new HttpError(400, 'Time range cannot exceed 31 days')

  const interval = req.query.interval ?? autoInterval(span)
  if (interval !== 'raw' && !INTERVALS[interval]) {
    throw new HttpError(400, `interval must be one of: raw, ${Object.keys(INTERVALS).join(', ')}`)
  }

  const params = [from, to]
  let filter = ''
  if (source.where) {
    params.push(source.whereValue)
    filter = `AND ${source.where} = $${params.length}`
  }

  let sql
  if (interval === 'raw') {
    sql = `SELECT recorded_at AS t, ${source.col} AS value
             FROM ${source.table}
            WHERE recorded_at BETWEEN $1 AND $2 ${filter} AND ${source.col} IS NOT NULL
            ORDER BY recorded_at LIMIT ${MAX_POINTS}`
  } else {
    params.push(INTERVALS[interval])
    sql = `SELECT date_bin($${params.length}::interval, recorded_at, TIMESTAMPTZ '2000-01-01') AS t,
                  avg(${source.col})::float8 AS value, min(${source.col})::float8 AS min, max(${source.col})::float8 AS max
             FROM ${source.table}
            WHERE recorded_at BETWEEN $1 AND $2 ${filter} AND ${source.col} IS NOT NULL
            GROUP BY 1 ORDER BY 1 LIMIT ${MAX_POINTS}`
  }

  const { rows } = await query(sql, params)
  const def = SENSOR_DEFS.find((s) => s.key === key)
  res.json({
    sensor: key,
    unit: def?.unit ?? source.unit ?? '',
    from,
    to,
    interval,
    points: rows.map((r) => ({
      t: new Date(r.t).getTime(),
      value: r.value,
      ...(interval !== 'raw' && { min: r.min, max: r.max }),
    })),
  })
})
