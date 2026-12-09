import 'dotenv/config'
import { assertEnv, env } from './config.js'
import { createApp } from './app.js'
import { pool } from './db.js'

assertEnv()

const server = createApp().listen(env.serverPort, () => console.log(`Smart Agriculture API listening on :${env.serverPort}`))

async function shutdown(signal) {
  console.log(`${signal} received, shutting down...`)
  server.close(async () => {
    await pool.end()
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 10_000).unref()
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
