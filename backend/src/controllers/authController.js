import bcrypt from 'bcrypt'
import { pool, query } from '../db.js'
import { env } from '../config.js'
import { signToken } from '../middleware/auth.js'
import { logActivity } from '../services/activityService.js'
import { HttpError, asyncHandler, requireString } from '../utils.js'

// Compared against when the username does not exist, so response time doesn't leak which usernames exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10)

// POST /api/auth/login   { username, password }
export const login = asyncHandler(async (req, res) => {
  const username = requireString(req.body?.username, 'username', { max: 50 })
  const password = requireString(req.body?.password, 'password', { max: 72, trim: false })

  const {
    rows: [user],
  } = await query('SELECT * FROM users WHERE username = $1', [username])
  const passwordOk = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH)
  if (!user || !passwordOk || !user.is_active) throw new HttpError(401, 'Invalid username or password')

  await query('UPDATE users SET last_login_at = now() WHERE id = $1', [user.id])
  await logActivity(pool, 'system', `${user.name} login`, user.id)

  res.json({
    token: signToken(user),
    tokenType: 'Bearer',
    expiresIn: env.jwtExpiresIn,
    user: { id: user.id, username: user.username, name: user.name, role: user.role },
  })
})

// POST /api/auth/logout
// JWTs are stateless: the client discards the token. We only record the event.
// (For server-side revocation add a token blacklist table or switch to sessions.)
export const logout = asyncHandler(async (req, res) => {
  await logActivity(pool, 'system', `${req.user.name} logout`, req.user.id)
  res.status(204).end()
})

// GET /api/auth/me
export const me = (req, res) => res.json({ user: req.user })
