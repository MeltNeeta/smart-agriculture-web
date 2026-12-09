import { query } from '../db.js'
import { PUMPS, PUMP_LABELS } from '../constants.js'
import { asyncHandler, requireBool, requireEnum, toMs } from '../utils.js'
import { issueCommand } from '../services/commandService.js'
import { assertCanSetPump } from '../services/safetyService.js'

// GET /api/pumps - latest known state of each pump
export const listPumps = asyncHandler(async (_req, res) => {
  const { rows } = await query('SELECT DISTINCT ON (pump) * FROM pump_state_log ORDER BY pump, recorded_at DESC, id DESC')
  const byPump = Object.fromEntries(rows.map((r) => [r.pump, r]))
  res.json(
    Object.fromEntries(
      PUMPS.map((p) => [
        p,
        {
          on: byPump[p]?.is_on ?? false,
          manual: byPump[p]?.is_manual ?? false,
          blocked: byPump[p]?.is_blocked ?? false,
          reason: byPump[p]?.block_reason ?? null,
          since: toMs(byPump[p]?.recorded_at),
        },
      ]),
    ),
  )
})

// POST /api/pumps/:pump   { on: true|false }   (ADMIN) -> 202 + command
export const setPump = asyncHandler(async (req, res) => {
  const pump = requireEnum(String(req.params.pump).toUpperCase(), PUMPS, 'pump')
  const on = requireBool(req.body?.on, 'on')

  await assertCanSetPump(pump, on)
  const result = await issueCommand({
    type: 'PUMP_SET',
    payload: { pump, on },
    user: req.user,
    activityMessage: `${req.user.name} meminta pompa ${PUMP_LABELS[pump]} ${on ? 'ON' : 'OFF'}`,
  })
  res.status(202).json(result)
})
