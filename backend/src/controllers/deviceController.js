import { pool, withTransaction } from '../db.js'
import { PIPE_IDS, PUMPS, PUMP_LABELS, DEFAULT_PIPE_SECONDS } from '../constants.js'
import { HttpError, asyncHandler, isObj, parseId, parseLimit, requireBool, requireEnum, requireString } from '../utils.js'
import { bus } from '../services/eventBus.js'
import { ingestReadings } from '../services/readingService.js'
import { touchDevice } from '../services/deviceService.js'
import { logActivity } from '../services/activityService.js'
import { clearAlert, raiseAlert } from '../services/alertService.js'
import { expireStale, formatCommand } from '../services/commandService.js'

// All routes here are authenticated with the X-Device-Key header (see deviceAuth middleware).

// POST /api/device/readings - one batched sensor tick (shape matches the frontend snapshot)
export const postReadings = asyncHandler(async (req, res) => {
  const result = await withTransaction(async (db) => {
    const r = await ingestReadings(db, req.body)
    await touchDevice(db)
    return r
  })
  bus.changed()
  res.status(201).json(result)
})

// POST /api/device/heartbeat   { ip? }
// Response tells the ESP how many commands are waiting so it can poll only when needed.
export const heartbeat = asyncHandler(async (req, res) => {
  const ip = typeof req.body?.ip === 'string' ? req.body.ip.slice(0, 45) : null
  await touchDevice(pool, { detail: ip ? `IP ${ip}` : null })
  const {
    rows: [{ count }],
  } = await pool.query(`SELECT count(*)::int AS count FROM device_commands WHERE status = 'PENDING' AND expires_at > now()`)
  bus.changed()
  res.json({ ok: true, serverTime: new Date().toISOString(), pendingCommands: count })
})

// GET /api/device/commands/pending?limit=  - claims pending commands (PENDING -> SENT)
export const pendingCommands = asyncHandler(async (req, res) => {
  const limit = parseLimit(req.query.limit, 10, 50)
  await expireStale()
  await touchDevice(pool)
  const { rows } = await pool.query(
    `UPDATE device_commands SET status = 'SENT', sent_at = now()
      WHERE id IN (SELECT id FROM device_commands
                    WHERE status = 'PENDING' AND expires_at > now()
                    ORDER BY id LIMIT $1 FOR UPDATE SKIP LOCKED)
      RETURNING *`,
    [limit],
  )
  if (rows.length) bus.changed()
  res.json({ commands: rows.sort((a, b) => a.id - b.id).map(formatCommand) })
})

// POST /api/device/commands/:id/ack   { ok: boolean, message? }
export const ackCommand = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id)
  const ok = requireBool(req.body?.ok, 'ok')
  const message = typeof req.body?.message === 'string' ? req.body.message.slice(0, 500) : null

  const command = await withTransaction(async (db) => {
    const {
      rows: [cmd],
    } = await db.query('SELECT * FROM device_commands WHERE id = $1 FOR UPDATE', [id])
    if (!cmd) throw new HttpError(404, 'Command not found')
    if (!['PENDING', 'SENT'].includes(cmd.status)) {
      throw new HttpError(409, `Command is already ${cmd.status}`)
    }

    const {
      rows: [updated],
    } = await db.query(
      `UPDATE device_commands SET status = $2::command_status, acked_at = now(), result_message = $3
        WHERE id = $1 RETURNING *`,
      [id, ok ? 'ACKED' : 'FAILED', message],
    )
    if (ok && cmd.type === 'GARDEN_MODE_SET') {
      await db.query('UPDATE system_state SET garden_mode = $1::garden_mode WHERE id = 1', [cmd.payload.mode])
    }
    await logActivity(
      db,
      'system',
      `Perintah #${id} (${cmd.type}) ${ok ? 'berhasil' : 'gagal'}${message ? `: ${message}` : ''}`,
    )
    await touchDevice(db)
    return updated
  })
  bus.changed()
  res.json({ command: formatCommand(command) })
})

// POST /api/device/events   { events: [ ... ] }  (1-100 events, applied atomically)
//   { type:'PUMP', pump:'GARDEN', on:true, manual?, blocked?, reason? }
//   { type:'CYCLE_START', trigger:'AUTO|SCHEDULE|MANUAL', commandId?, note?,
//       pipes:[{ pipeId:'A', plannedDurationS?, reason? }, ...] }
//   { type:'PIPE_START', pipeId:'A' }
//   { type:'PIPE_END', pipeId:'A', status:'COMPLETED|ABORTED' }
//   { type:'CYCLE_END', status:'COMPLETED|ABORTED', note? }
//   { type:'ALERT_RAISE', code, level:'info|warning|danger', title, message }
//   { type:'ALERT_CLEAR', code }
//   { type:'LOG', category, message }
export const postEvents = asyncHandler(async (req, res) => {
  const events = Array.isArray(req.body?.events) ? req.body.events : null
  if (!events || events.length === 0 || events.length > 100) {
    throw new HttpError(400, 'Body must be { events: [...] } with 1-100 items')
  }
  const results = await withTransaction(async (db) => {
    const out = []
    for (const ev of events) out.push(await applyEvent(db, ev))
    await touchDevice(db)
    return out
  })
  bus.changed()
  res.json({ results })
})

// ---------------------------------------------------------------------------

async function closeCycle(db, cycleId, status, note) {
  await db.query(
    `UPDATE irrigation_pipe_runs
        SET status = CASE status WHEN 'RUNNING' THEN $2::run_status ELSE 'SKIPPED'::run_status END,
            ended_at = CASE WHEN status = 'RUNNING' THEN now() ELSE ended_at END
      WHERE cycle_id = $1 AND status IN ('RUNNING', 'QUEUED')`,
    [cycleId, status],
  )
  await db.query(
    `UPDATE irrigation_cycles
        SET status = $2::run_status, finished_at = now(),
            note = CASE WHEN $3::text IS NULL THEN note ELSE concat_ws(' | ', note, $3::text) END
      WHERE id = $1`,
    [cycleId, status, note],
  )
}

const runningCycle = async (db) =>
  (await db.query(`SELECT id FROM irrigation_cycles WHERE status = 'RUNNING' LIMIT 1`)).rows[0] ?? null

async function applyEvent(db, ev) {
  if (!isObj(ev)) throw new HttpError(400, 'Each event must be an object')
  const type = ev.type

  switch (type) {
    case 'PUMP': {
      const pump = requireEnum(ev.pump, PUMPS, 'pump')
      const on = requireBool(ev.on, 'on')
      const manual = ev.manual === true
      const blocked = ev.blocked === true
      const reason = blocked && typeof ev.reason === 'string' ? ev.reason.slice(0, 500) : null

      // Log state *changes* only - skip exact duplicates of the latest row.
      const {
        rows: [last],
      } = await db.query(
        `SELECT is_on, is_manual, is_blocked, block_reason FROM pump_state_log
          WHERE pump = $1 ORDER BY recorded_at DESC, id DESC LIMIT 1`,
        [pump],
      )
      if (last && last.is_on === on && last.is_manual === manual && last.is_blocked === blocked && (last.block_reason ?? null) === reason) {
        return { type, applied: false }
      }
      await db.query(
        'INSERT INTO pump_state_log (pump, is_on, is_manual, is_blocked, block_reason) VALUES ($1,$2,$3,$4,$5)',
        [pump, on, manual, blocked, reason],
      )
      const label = PUMP_LABELS[pump]
      await logActivity(
        db,
        'pump',
        blocked ? `Pompa ${label} diblokir${reason ? `: ${reason}` : ''}` : `Pompa ${label} ${on ? 'aktif' : 'mati'}${manual ? ' (manual)' : ''}`,
      )
      return { type, applied: true }
    }

    case 'CYCLE_START': {
      const trigger = requireEnum(ev.trigger, ['AUTO', 'SCHEDULE', 'MANUAL'], 'trigger')
      if (!Array.isArray(ev.pipes) || ev.pipes.length === 0) throw new HttpError(400, 'pipes must be a non-empty array')
      const pipes = ev.pipes.map((p) => {
        const pipeId = requireEnum(p?.pipeId, PIPE_IDS, 'pipeId')
        const planned = p.plannedDurationS ?? DEFAULT_PIPE_SECONDS
        if (!Number.isInteger(planned) || planned < 1 || planned > 3600) {
          throw new HttpError(400, 'plannedDurationS must be an integer between 1 and 3600')
        }
        return { pipeId, planned, reason: typeof p.reason === 'string' ? p.reason.slice(0, 500) : null }
      })
      if (new Set(pipes.map((p) => p.pipeId)).size !== pipes.length) throw new HttpError(400, 'pipeId values must be unique')

      let requestedBy = null
      if (ev.commandId !== undefined) {
        const { rows } = await db.query('SELECT requested_by FROM device_commands WHERE id = $1', [parseId(ev.commandId, 'commandId')])
        requestedBy = rows[0]?.requested_by ?? null
      }

      // The device is the source of truth: a missed CYCLE_END must not block a new cycle.
      const { rows: stale } = await db.query(`SELECT id FROM irrigation_cycles WHERE status = 'RUNNING'`)
      for (const c of stale) await closeCycle(db, c.id, 'ABORTED', 'Superseded by a new cycle')

      const {
        rows: [cycle],
      } = await db.query(
        `INSERT INTO irrigation_cycles (trigger_type, status, requested_by, note)
         VALUES ($1, 'RUNNING', $2, $3) RETURNING id`,
        [trigger, requestedBy, typeof ev.note === 'string' ? ev.note.slice(0, 500) : null],
      )
      for (const [i, p] of pipes.entries()) {
        await db.query(
          `INSERT INTO irrigation_pipe_runs (cycle_id, pipe_id, sequence_no, status, planned_duration_s, reason)
           VALUES ($1, $2, $3, 'QUEUED', $4, $5)`,
          [cycle.id, p.pipeId, i, p.planned, p.reason],
        )
      }
      await logActivity(db, 'pump', `Siklus penyiraman ${trigger.toLowerCase()} dimulai (${pipes.map((p) => `Pipa ${p.pipeId}`).join(' -> ')})`, requestedBy)
      return { type, applied: true, cycleId: cycle.id }
    }

    case 'PIPE_START': {
      const pipeId = requireEnum(ev.pipeId, PIPE_IDS, 'pipeId')
      const cycle = await runningCycle(db)
      if (!cycle) return { type, applied: false, reason: 'no running cycle' }
      const { rowCount } = await db.query(
        `UPDATE irrigation_pipe_runs SET status = 'RUNNING', started_at = now()
          WHERE cycle_id = $1 AND pipe_id = $2 AND status = 'QUEUED'`,
        [cycle.id, pipeId],
      )
      if (rowCount) await logActivity(db, 'pump', `Katup Pipa ${pipeId} dibuka`)
      return { type, applied: rowCount > 0 }
    }

    case 'PIPE_END': {
      const pipeId = requireEnum(ev.pipeId, PIPE_IDS, 'pipeId')
      const status = requireEnum(ev.status, ['COMPLETED', 'ABORTED'], 'status')
      const cycle = await runningCycle(db)
      if (!cycle) return { type, applied: false, reason: 'no running cycle' }
      const { rowCount } = await db.query(
        `UPDATE irrigation_pipe_runs SET status = $3::run_status, ended_at = now()
          WHERE cycle_id = $1 AND pipe_id = $2 AND status = 'RUNNING'`,
        [cycle.id, pipeId, status],
      )
      if (rowCount) await logActivity(db, 'pump', `Katup Pipa ${pipeId} ditutup (${status.toLowerCase()})`)
      return { type, applied: rowCount > 0 }
    }

    case 'CYCLE_END': {
      const status = requireEnum(ev.status, ['COMPLETED', 'ABORTED'], 'status')
      const cycle = await runningCycle(db)
      if (!cycle) return { type, applied: false, reason: 'no running cycle' }
      const note = typeof ev.note === 'string' ? ev.note.slice(0, 500) : null
      await closeCycle(db, cycle.id, status, note)
      await logActivity(db, 'pump', `Siklus penyiraman ${status === 'COMPLETED' ? 'selesai' : 'dibatalkan'}${note ? `: ${note}` : ''}`)
      return { type, applied: true, cycleId: cycle.id }
    }

    case 'ALERT_RAISE': {
      const created = await raiseAlert(db, {
        code: requireString(ev.code, 'code', { max: 50 }),
        level: requireEnum(ev.level, ['info', 'warning', 'danger'], 'level'),
        title: requireString(ev.title, 'title', { max: 200 }),
        message: requireString(ev.message, 'message', { max: 2000 }),
      })
      return { type, applied: created }
    }

    case 'ALERT_CLEAR':
      return { type, applied: await clearAlert(db, requireString(ev.code, 'code', { max: 50 })) }

    case 'LOG': {
      await logActivity(db, requireString(ev.category, 'category', { max: 30 }), requireString(ev.message, 'message', { max: 1000 }))
      return { type, applied: true }
    }

    default:
      throw new HttpError(400, `Unknown event type: ${String(type)}`)
  }
}
