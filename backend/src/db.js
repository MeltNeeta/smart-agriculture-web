import pg from 'pg'
import { env } from './config.js'

// NUMERIC and BIGINT come back as strings by default - parse them to numbers.
pg.types.setTypeParser(1700, (v) => parseFloat(v))
pg.types.setTypeParser(20, (v) => Number(v))

export const pool = new pg.Pool({
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
})

export const query = (text, params) => pool.query(text, params)

export async function withTransaction(fn) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    client.release()
  }
}

