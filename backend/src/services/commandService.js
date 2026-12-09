import { pool, query } from '../db.js'
import { env } from '../config.js'
import { bus } from './eventBus.js'
import { logActivity } from './activityService.js'
import { describeDevice, fetchSystemState } from './deviceService.js'

export function formatCommand(row) {
  return {
    id: row.id,
    type: row.type,
    payload: row.payload,
    status: row.status,
    createdAt: row.created_at,
    sentAt: row.sent_at,
    ackedAt: row.acked_at,
    expiresAt: row.expires_at,
    resultMessage: row.result_message,
  }
}

// Commands that were never picked up / acknowledged in time must never run late.
export async function expireStale(db = pool) {
  const { rowCount } = await db.query(
    `UPDATE device_commands SET status = 'EXPIRED'
      WHERE status IN ('PENDING', 'SENT') AND expires_at < now()`,
  )
  if (rowCount) bus.changed()
  return rowCount
}

// Queue a command for the ESP32 (it picks it up via polling or MQTT) and log who asked.
export async function issueCommand({ type, payload, user, activityMessage }) {
  const {
    rows: [row],
  } = await query(
    `INSERT INTO device_commands (type, payload, requested_by, expires_at)
     VALUES ($1, $2, $3, now() + ($4::int * interval '1 second'))
     RETURNING *`,
    [type, JSON.stringify(payload), user.id, env.commandTtlSeconds],
  )
  await logActivity(pool, 'system', activityMessage, user.id)
  bus.changed()
  // For an MQTT setup, publish `row` to the device topic here.
  const deviceConnected = describeDevice(await fetchSystemState()).connected
  return { command: formatCommand(row), deviceConnected }
}
