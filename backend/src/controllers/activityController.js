import { query } from '../db.js'
import { asyncHandler, parseLimit, parseOffset, toMs } from '../utils.js'

// GET /api/activity?limit=&offset=&type=
export const listActivity = asyncHandler(async (req, res) => {
  const limit = parseLimit(req.query.limit, 50, 200)
  const offset = parseOffset(req.query.offset)
  const type = typeof req.query.type === 'string' ? req.query.type : null
  const { rows } = await query(
    `SELECT a.id, a.ts, a.type, a.message, a.user_id, u.username
       FROM activity_log a LEFT JOIN users u ON u.id = a.user_id
      WHERE ($1::text IS NULL OR a.type = $1)
      ORDER BY a.ts DESC, a.id DESC LIMIT $2 OFFSET $3`,
    [type, limit, offset],
  )
  res.json({
    activity: rows.map((r) => ({
      id: String(r.id),
      ts: toMs(r.ts),
      type: r.type,
      message: r.message,
      userId: r.user_id,
      username: r.username,
    })),
    limit,
    offset,
  })
})
