import { pool, query } from '../db.js'
import { bus } from '../services/eventBus.js'
import { logActivity } from '../services/activityService.js'
import { HttpError, asyncHandler, parseId, parseLimit, requireEnum } from '../utils.js'

const format = (a) => ({
  id: a.id,
  code: a.code,
  level: a.level,
  title: a.title,
  message: a.message,
  createdAt: a.created_at,
  resolvedAt: a.resolved_at,
  acknowledgedAt: a.acknowledged_at,
  acknowledgedBy: a.acknowledged_by,
})

// GET /api/alerts?status=active|resolved|all&limit=
export const listAlerts = asyncHandler(async (req, res) => {
  const status = requireEnum(req.query.status ?? 'active', ['active', 'resolved', 'all'], 'status')
  const limit = parseLimit(req.query.limit, 50, 200)
  const where = { active: 'WHERE resolved_at IS NULL', resolved: 'WHERE resolved_at IS NOT NULL', all: '' }[status]
  const { rows } = await query(`SELECT * FROM alerts ${where} ORDER BY created_at DESC LIMIT $1`, [limit])
  res.json({ alerts: rows.map(format) })
})

// POST /api/alerts/:id/ack   (ADMIN) - idempotent
export const acknowledgeAlert = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id)
  const {
    rows: [alert],
  } = await query('SELECT * FROM alerts WHERE id = $1', [id])
  if (!alert) throw new HttpError(404, 'Alert not found')
  if (alert.acknowledged_at) return res.json({ alert: format(alert) })

  const {
    rows: [updated],
  } = await query('UPDATE alerts SET acknowledged_at = now(), acknowledged_by = $2 WHERE id = $1 RETURNING *', [
    id,
    req.user.id,
  ])
  await logActivity(pool, 'system', `${req.user.name} mengakui peringatan ${alert.code}`, req.user.id)
  bus.changed()
  res.json({ alert: format(updated) })
})
