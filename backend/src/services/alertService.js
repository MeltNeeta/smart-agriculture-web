import { logActivity } from './activityService.js'

export async function raiseAlert(db, { code, level, title, message }) {
  const { rowCount } = await db.query(
    `INSERT INTO alerts (code, level, title, message)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (code) WHERE resolved_at IS NULL DO NOTHING`,
    [code, level, title, message],
  )
  if (rowCount) await logActivity(db, 'system', `Peringatan: ${title}`)
  return rowCount > 0
}

export async function clearAlert(db, code) {
  const { rowCount } = await db.query(
    'UPDATE alerts SET resolved_at = now() WHERE code = $1 AND resolved_at IS NULL',
    [code],
  )
  if (rowCount) await logActivity(db, 'system', `Peringatan ${code} teratasi`)
  return rowCount > 0
}

const toggle = (db, active, alert) => (active ? raiseAlert(db, alert) : clearAlert(db, alert.code))

// Auto-raise / auto-clear alerts from a freshly ingested batch.
// Only sections present in the batch are evaluated.
export async function evaluateReadings(db, n) {
  for (const s of n.soil ?? []) {
    await toggle(db, s.quality === 'error', {
      code: `SOIL_ERR_${s.sensorId}`,
      level: 'danger',
      title: `Sensor kelembapan ${s.sensorId} tidak valid`,
      message: `Kelembapan tanah ${s.zoneLabel} tidak tersedia (error) - zona tidak dievaluasi untuk keputusan penyiraman, tetap ikut tersiram bila pipa aktif.`,
    })
  }
  if (n.hydro) {
    await toggle(db, n.hydro.phQuality === 'error', {
      code: 'PH_ERR', level: 'danger', title: 'Sensor pH tidak valid',
      message: 'Pembacaan pH hidroponik tidak tersedia (error).',
    })
    await toggle(db, n.hydro.tdsQuality === 'error', {
      code: 'TDS_ERR', level: 'danger', title: 'Sensor TDS tidak valid',
      message: 'Pembacaan TDS hidroponik tidak tersedia (error).',
    })
    if (n.hydro.reservoirState) {
      await toggle(db, n.hydro.reservoirState === 'LOW', {
        code: 'RESERVOIR_LOW', level: 'warning', title: 'Level reservoir rendah',
        message: 'Level reservoir hidroponik di bawah ambang batas bawah.',
      })
    }
  }
  if (n.garden?.torenState) {
    await toggle(db, n.garden.torenState === 'LOW', {
      code: 'TOREN_LOW', level: 'warning', title: 'Level toren rendah',
      message: 'Level toren air taman di bawah ambang batas bawah.',
    })
  }
}
