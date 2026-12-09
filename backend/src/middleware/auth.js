import jwt from 'jsonwebtoken'
import { env } from '../config.js'
import { query } from '../db.js'
import { HttpError, asyncHandler } from '../utils.js'

export const signToken = (user) =>
  jwt.sign({ sub: String(user.id), role: user.role }, env.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: env.jwtExpiresIn,
  })

// Verifies the Bearer token, then re-checks the user in the DB so that
// role changes / deactivation take effect immediately.
// allowQueryToken: EventSource cannot set headers, so /stream accepts ?token=
export function authenticate({ allowQueryToken = false } = {}) {
  return asyncHandler(async (req, _res, next) => {
    const header = req.get('authorization') || ''
    let token = header.startsWith('Bearer ') ? header.slice(7) : null
    if (!token && allowQueryToken && typeof req.query.token === 'string') token = req.query.token
    if (!token) throw new HttpError(401, 'Authentication required')

    let payload
    try {
      payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] })
    } catch {
      throw new HttpError(401, 'Invalid or expired token')
    }

    const {
      rows: [user],
    } = await query('SELECT id, username, name, role, is_active FROM users WHERE id = $1', [payload.sub])
    if (!user || !user.is_active) throw new HttpError(401, 'Account not found or disabled')

    req.user = { id: user.id, username: user.username, name: user.name, role: user.role }
    next()
  })
}

export const requireRole =
  (...roles) =>
  (req, _res, next) =>
    roles.includes(req.user?.role) ? next() : next(new HttpError(403, 'You do not have permission for this action'))
