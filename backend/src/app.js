import express from 'express'
import cors from 'cors'
import { env } from './config.js'
import routes from './routes/index.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.use(cors({ origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(',').map((s) => s.trim()) }))
  app.use(express.json({ limit: '256kb' }))
  app.use('/api', routes)
  app.use(notFound)
  app.use(errorHandler)
  return app
}
