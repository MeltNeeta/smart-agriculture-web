const int = (v, d) => {
  const n = Number.parseInt(v, 10)
  return Number.isFinite(n) ? n : d
}

export const env = {
  serverPort: int(process.env.PORT, 3000),
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  commandTtlSeconds: int(process.env.COMMAND_TTL_SECONDS, 30),
  deviceTimeoutSeconds: int(process.env.DEVICE_TIMEOUT_SECONDS, 30),
  sensorStaleSeconds: int(process.env.SENSOR_STALE_SECONDS, 120),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  deviceApiKey: process.env.DEVICE_API_KEY,
}

export function assertEnv() {
  const missing = ['JWT_SECRET', 'DEVICE_API_KEY'].filter((k) => !process.env[k])
  if (missing.length) throw new Error(`Missing required env vars: ${missing.join(', ')}`)
}
