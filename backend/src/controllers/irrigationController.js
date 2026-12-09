import { query } from '../db.js'
import { PIPE_IDS, DEFAULT_PIPE_SECONDS } from '../constants.js'
import { HttpError, asyncHandler, parseLimit, parseOffset, requireEnum } from '../utils.js'
import { issueCommand } from '../services/commandService.js'
import { assertGardenWaterAvailable, assertNoRunningCycle } from '../services/safetyService.js'

const STATUSES = ['QUEUED', 'RUNNING', 'COMPLETED', 'ABORTED', 'SKIPPED']

const cycleSql = (where, tail = '') => `
  SELECT c.id, c.trigger_type AS "triggerType", c.status,
         c.started_at AS "startedAt", c.finished_at AS "finishedAt", c.note,
         c.requested_by AS "requestedBy", u.username AS "requestedByUsername",
         COALESCE(json_agg(json_build_object(
           'id', r.id, 'pipeId', r.pipe_id, 'sequenceNo', r.sequence_no, 'status', r.status,
           'plannedDurationS', r.planned_duration_s, 'startedAt', r.started_at,
           'endedAt', r.ended_at, 'reason', r.reason
         ) ORDER BY r.sequence_no) FILTER (WHERE r.id IS NOT NULL), '[]'::json) AS pipes
    FROM irrigation_cycles c
    LEFT JOIN irrigation_pipe_runs r ON r.cycle_id = c.id
    LEFT JOIN users u ON u.id = c.requested_by
   ${where}
   GROUP BY c.id, u.username
   ORDER BY c.started_at DESC
   ${tail}`

function parseDuration(v) {
  if (v === undefined || v === null) return DEFAULT_PIPE_SECONDS
  if (!Number.isInteger(v) || v < 10 || v > 600) {
    throw new HttpError(400, 'durationSeconds must be an integer between 10 and 600')
  }
  return v
}

// GET /api/irrigation/cycles?status=&limit=&offset=
export const listCycles = asyncHandler(async (req, res) => {
  const status = req.query.status === undefined ? null : requireEnum(req.query.status, STATUSES, 'status')
  const limit = parseLimit(req.query.limit, 20, 200)
  const offset = parseOffset(req.query.offset)
  const { rows } = await query(
    cycleSql(`WHERE ($1::run_status IS NULL OR c.status = $1::run_status)`, 'LIMIT $2 OFFSET $3'),
    [status, limit, offset],
  )
  res.json({ cycles: rows, limit, offset })
})

// GET /api/irrigation/cycles/current
export const getCurrentCycle = asyncHandler(async (_req, res) => {
  const { rows } = await query(cycleSql(`WHERE c.status = 'RUNNING'`, 'LIMIT 1'))
  res.json({ running: rows.length > 0, cycle: rows[0] ?? null })
})

// POST /api/irrigation/start   { pipeId: "A"|"B", durationSeconds? }   (ADMIN) -> 202 + command
export const startManual = asyncHandler(async (req, res) => {
  const pipeId = requireEnum(req.body?.pipeId, PIPE_IDS, 'pipeId')
  const durationSeconds = parseDuration(req.body?.durationSeconds)

  await assertNoRunningCycle()
  await assertGardenWaterAvailable()
  const result = await issueCommand({
    type: 'IRRIGATION_START',
    payload: { pipeId, durationSeconds },
    user: req.user,
    activityMessage: `${req.user.name} meminta penyiraman manual Pipa ${pipeId} (${durationSeconds} dtk)`,
  })
  res.status(202).json(result)
})

// POST /api/irrigation/start-cycle   { durationSeconds? }   (ADMIN) -> 202 + command
// Runs the full cycle: Pipe A, pause, Pipe B.
export const startCycle = asyncHandler(async (req, res) => {
  const durationSeconds = parseDuration(req.body?.durationSeconds)

  await assertNoRunningCycle()
  await assertGardenWaterAvailable()
  const result = await issueCommand({
    type: 'IRRIGATION_CYCLE_START',
    payload: { pipes: PIPE_IDS, durationSeconds },
    user: req.user,
    activityMessage: `${req.user.name} meminta siklus penyiraman penuh (${PIPE_IDS.join(' -> ')})`,
  })
  res.status(202).json(result)
})

// POST /api/irrigation/stop   (ADMIN) -> 202 + command
// Never blocked by safety checks: stopping must always be possible.
export const stop = asyncHandler(async (req, res) => {
  const result = await issueCommand({
    type: 'IRRIGATION_STOP',
    payload: {},
    user: req.user,
    activityMessage: `${req.user.name} meminta penyiraman dihentikan`,
  })
  res.status(202).json(result)
})
