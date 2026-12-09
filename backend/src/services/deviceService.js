import { pool } from '../db.js'
import { env } from '../config.js'

// "online" is computed from the last-seen time, so a device that silently
// disappears is reported as disconnected without needing a background job.
export async function fetchSystemState(db = pool) {
  const {
    rows: [row],
  } = await db.query(
    `SELECT *,
            (esp32_last_seen_at IS NOT NULL
             AND esp32_last_seen_at > now() - ($1::int * interval '1 second')) AS online
       FROM system_state WHERE id = 1`,
    [env.deviceTimeoutSeconds],
  )
  return row ?? null
}

export function describeDevice(row) {
  const connected = Boolean(row?.online)
  let detail = row?.esp32_detail ?? null
  if (!connected) detail = row?.esp32_last_seen_at ? 'Tidak ada data terbaru dari perangkat' : 'Belum ada data dari perangkat'
  return {
    connected,
    label: connected ? 'Terhubung' : 'Tidak terhubung',
    detail,
    lastSeenAt: row?.esp32_last_seen_at ? new Date(row.esp32_last_seen_at).getTime() : null,
  }
}

// Any authenticated message from the ESP counts as a sign of life.
export async function touchDevice(db, { detail = null } = {}) {
  await db.query(
    `UPDATE system_state
        SET esp32_connected = TRUE,
            esp32_label = 'Terhubung',
            esp32_detail = COALESCE($1, esp32_detail),
            esp32_last_seen_at = now(),
            status = 'ONLINE'
      WHERE id = 1`,
    [detail],
  )
}
