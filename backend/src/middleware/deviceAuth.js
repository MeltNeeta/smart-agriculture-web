import crypto from 'node:crypto'
import { env } from '../config.js'
import { HttpError } from '../utils.js'

// The ESP32 authenticates with a shared secret in the X-Device-Key header.
export function deviceAuth(req, _res, next) {
  const provided = Buffer.from(req.get('x-device-key') || '')
  const expected = Buffer.from(env.deviceApiKey || '')
  const ok = expected.length > 0 && provided.length === expected.length && crypto.timingSafeEqual(provided, expected)
  next(ok ? undefined : new HttpError(401, 'Invalid device key'))
}
