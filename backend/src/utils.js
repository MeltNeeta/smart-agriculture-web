export class HttpError extends Error {
  constructor(status, message, details) {
    super(message)
    this.status = status
    this.details = details
  }
}

export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

export const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

export function requireEnum(value, list, field) {
  if (!list.includes(value)) throw new HttpError(400, `${field} must be one of: ${list.join(', ')}`)
  return value
}

export function requireBool(value, field) {
  if (typeof value !== 'boolean') throw new HttpError(400, `${field} must be a boolean`)
  return value
}

export function requireString(value, field, { min = 1, max = 255, trim = true } = {}) {
  if (typeof value !== 'string') throw new HttpError(400, `${field} must be a string`)
  const v = trim ? value.trim() : value
  if (v.length < min || v.length > max) {
    throw new HttpError(400, `${field} must be between ${min} and ${max} characters`)
  }
  return v
}

export function parseId(value, field = 'id') {
  const n = Number(value)
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, `${field} must be a positive integer`)
  return n
}

export function parseLimit(value, def = 50, max = 500) {
  if (value === undefined) return def
  const n = Number(value)
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, 'limit must be a positive integer')
  return Math.min(n, max)
}

export function parseOffset(value) {
  if (value === undefined) return 0
  const n = Number(value)
  if (!Number.isInteger(n) || n < 0) throw new HttpError(400, 'offset must be zero or a positive integer')
  return n
}

export function parseDate(value, field, fallback) {
  if (value === undefined) return fallback
  const d = new Date(/^\d+$/.test(String(value)) ? Number(value) : value)
  if (Number.isNaN(d.getTime())) throw new HttpError(400, `${field} must be an ISO date or epoch milliseconds`)
  return d
}

export const toMs = (d) => (d ? new Date(d).getTime() : null)
