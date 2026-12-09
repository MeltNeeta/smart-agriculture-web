import bcrypt from 'bcrypt'
import { pool, query } from '../db.js'
import { logActivity } from '../services/activityService.js'
import { HttpError, asyncHandler, isObj, parseId, requireEnum, requireString } from '../utils.js'

const ROLES = ['ADMIN', 'VIEWER']
const COLUMNS = 'id, username, name, role, is_active, last_login_at, created_at'

const format = (u) => ({
  id: u.id,
  username: u.username,
  name: u.name,
  role: u.role,
  isActive: u.is_active,
  lastLoginAt: u.last_login_at,
  createdAt: u.created_at,
})

const parsePassword = (v) => requireString(v, 'password', { min: 8, max: 72, trim: false }) // bcrypt max is 72 bytes

// GET /api/users   (ADMIN)
export const listUsers = asyncHandler(async (_req, res) => {
  const { rows } = await query(`SELECT ${COLUMNS} FROM users ORDER BY id`)
  res.json({ users: rows.map(format) })
})

// POST /api/users   { username, password, name, role? }   (ADMIN)
export const createUser = asyncHandler(async (req, res) => {
  const b = isObj(req.body) ? req.body : {}
  const username = requireString(b.username, 'username', { min: 3, max: 50 })
  if (!/^[A-Za-z0-9_.-]+$/.test(username)) {
    throw new HttpError(400, 'username may only contain letters, digits, _ . -')
  }
  const password = parsePassword(b.password)
  const name = requireString(b.name, 'name', { max: 100 })
  const role = b.role === undefined ? 'VIEWER' : requireEnum(b.role, ROLES, 'role')

  try {
    const {
      rows: [user],
    } = await query(
      `INSERT INTO users (username, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
      [username, await bcrypt.hash(password, 10), name, role],
    )
    await logActivity(pool, 'system', `${req.user.name} membuat pengguna ${username} (${role})`, req.user.id)
    res.status(201).json({ user: format(user) })
  } catch (err) {
    if (err.code === '23505') throw new HttpError(409, 'Username already exists')
    throw err
  }
})

// PATCH /api/users/:id   { name?, role?, isActive? }   (ADMIN)
export const updateUser = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id)
  const b = isObj(req.body) ? req.body : {}
  const sets = []
  const params = []
  const add = (column, value) => {
    params.push(value)
    sets.push(`${column} = $${params.length}`)
  }

  if (b.name !== undefined) add('name', requireString(b.name, 'name', { max: 100 }))
  if (b.role !== undefined) add('role', requireEnum(b.role, ROLES, 'role'))
  if (b.isActive !== undefined) {
    if (typeof b.isActive !== 'boolean') throw new HttpError(400, 'isActive must be a boolean')
    add('is_active', b.isActive)
  }
  if (!sets.length) throw new HttpError(400, 'Provide at least one of: name, role, isActive')

  // Prevent an admin from locking themselves out.
  if (id === req.user.id && ((b.role !== undefined && b.role !== req.user.role) || b.isActive === false)) {
    throw new HttpError(400, 'You cannot change your own role or deactivate your own account')
  }

  params.push(id)
  const {
    rows: [user],
  } = await query(`UPDATE users SET ${sets.join(', ')} WHERE id = $${params.length} RETURNING ${COLUMNS}`, params)
  if (!user) throw new HttpError(404, 'User not found')
  await logActivity(pool, 'system', `${req.user.name} mengubah pengguna ${user.username}`, req.user.id)
  res.json({ user: format(user) })
})

// PATCH /api/users/:id/password   { password }   (ADMIN)
export const resetPassword = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id)
  const password = parsePassword(req.body?.password)
  const {
    rows: [user],
  } = await query('UPDATE users SET password_hash = $2 WHERE id = $1 RETURNING username', [
    id,
    await bcrypt.hash(password, 10),
  ])
  if (!user) throw new HttpError(404, 'User not found')
  await logActivity(pool, 'system', `${req.user.name} mereset password ${user.username}`, req.user.id)
  res.status(204).end()
})
