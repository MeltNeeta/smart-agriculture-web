import { HttpError } from '../utils.js'

export const notFound = (req, _res, next) =>
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`))

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (res.headersSent) return res.end()

  if (err.type === 'entity.parse.failed') err = new HttpError(400, 'Invalid JSON body')
  else if (err.type === 'entity.too.large') err = new HttpError(413, 'Request body too large')
  else if (err.code === '23505') err = new HttpError(409, 'Conflict: duplicate value or already running')
  else if (['23514', '22P02', '23503', '22003'].includes(err.code)) {
    err = new HttpError(400, 'Data rejected by database constraint')
  }

  if (!(err instanceof HttpError)) {
    console.error(err)
    return res.status(500).json({ error: { message: 'Internal server error' } })
  }
  res.status(err.status).json({ error: { message: err.message, details: err.details } })
}
