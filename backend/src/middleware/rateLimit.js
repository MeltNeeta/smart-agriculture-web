import { HttpError } from '../utils.js'

// Small in-memory limiter (single process). Use Redis-backed limiter if you scale out.
export function rateLimit({ windowMs, max, key = (req) => req.ip }) {
  const hits = new Map()
  setInterval(() => {
    const now = Date.now()
    for (const [k, v] of hits) if (v.reset <= now) hits.delete(k)
  }, windowMs).unref()

  return (req, res, next) => {
    const k = key(req)
    const now = Date.now()
    let entry = hits.get(k)
    if (!entry || entry.reset <= now) {
      entry = { count: 0, reset: now + windowMs }
      hits.set(k, entry)
    }
    entry.count += 1
    if (entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.reset - now) / 1000)))
      return next(new HttpError(429, 'Too many attempts, try again later'))
    }
    next()
  }
}
