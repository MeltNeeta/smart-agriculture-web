// Smoke test: node scripts/smoke.mjs   (needs the server running on a FRESH database: schema.sql, sql/002_device_commands.sql,
// then seed_test_data.sql. It is not repeatable - it creates users/commands and changes state - so rebuild the DB before re-running;
// start the server with SENSOR_STALE_SECONDS=86400 so the safety checks accept the static seed data)
import 'dotenv/config'

const B = process.env.API_URL || 'http://localhost:3000/api'
let pass = 0, fail = 0
const dev = { 'X-Device-Key': process.env.DEVICE_API_KEY || 'devkey123', 'Content-Type': 'application/json' }
async function call(method, path, { token, body, headers } = {}) {
  const h = { ...(body !== undefined && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }), ...headers }
  const r = await fetch(B + path, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined })
  const text = await r.text()
  let json; try { json = JSON.parse(text) } catch { json = text }
  return { status: r.status, json }
}
function check(name, cond, extra) { cond ? pass++ : fail++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  -> ' + JSON.stringify(extra)}`) }

// --- auth
let r = await call('POST', '/auth/login', { body: { username: 'admin', password: 'wrong' } })
check('login wrong password -> 401', r.status === 401, r)
r = await call('POST', '/auth/login', { body: { username: 'disabled', password: 'disabled123' } })
check('login disabled user -> 401', r.status === 401, r)
r = await call('POST', '/auth/login', { body: { username: 'admin', password: 'admin123' } })
check('login admin (pgcrypto bcrypt hash) -> 200 + token', r.status === 200 && r.json.token, r)
const admin = r.json.token
r = await call('POST', '/auth/login', { body: { username: 'viewer', password: 'viewer123' } })
const viewer = r.json.token
check('login viewer', !!viewer, r)
r = await call('GET', '/snapshot')
check('snapshot without token -> 401', r.status === 401, r)
r = await call('GET', '/auth/me', { token: viewer })
check('me', r.json.user?.role === 'VIEWER', r)

// --- reads
r = await call('GET', '/config', { token: viewer })
check('config', r.status === 200 && r.json.zones.length === 6 && r.json.sensors.length === 10, r.json?.sensors?.length)
r = await call('GET', '/snapshot', { token: viewer })
const s = r.json
check('snapshot 200', r.status === 200, r)
check('snapshot shape: zones/pipes/alerts', s.garden?.zones.length === 6 && s.garden.pipes.length === 2 && Array.isArray(s.alerts), Object.keys(s))
check('snapshot: M4/B2 error, A3 none', s.garden.zones.find(z => z.id === 'B2').quality === 'error' && s.garden.zones.find(z => z.id === 'A3').quality === 'none', s.garden.zones)
check('snapshot: ESP offline before any device msg', s.system.esp32.connected === false, s.system)
check('snapshot: refill blocked from seed', s.hydro.pumpRefill.blocked === true, s.hydro.pumpRefill)
r = await call('GET', '/readings/history?sensor=ph&interval=5m&from=' + (Date.now() - 24 * 3600e3), { token: viewer })
check('history ph 5m buckets', r.status === 200 && r.json.points.length > 0 && 'min' in r.json.points[0], r.json)
r = await call('GET', '/readings/history?sensor=soil_B2', { token: viewer })
check('history soil_B2 (always error -> no points)', r.status === 200 && r.json.points.length === 0, r.json)
r = await call('GET', '/readings/history?sensor=soil_A1&interval=raw&from=' + (Date.now() - 24 * 3600e3), { token: viewer })
check('history soil_A1 raw', r.status === 200 && r.json.interval === 'raw' && r.json.points.length > 0, r.json.interval)
r = await call('GET', '/readings/history?sensor=bogus', { token: viewer })
check('history bad sensor -> 400', r.status === 400, r)
r = await call('GET', '/pumps', { token: viewer })
check('pumps', r.status === 200 && r.json.REFILL.blocked === true && r.json.CIRC.on === true, r.json)
r = await call('GET', '/irrigation/cycles?limit=5', { token: viewer })
check('cycles list w/ pipes', r.status === 200 && r.json.cycles[0].pipes.length >= 1, r.json)
r = await call('GET', '/irrigation/cycles/current', { token: viewer })
check('current cycle none', r.json.running === false, r.json)
r = await call('GET', '/alerts', { token: viewer })
check('alerts active (2)', r.json.alerts.length === 2, r.json.alerts.map(a => a.code))
const m4Alert = r.json.alerts.find(a => a.code === 'SOIL_ERR_M4')
r = await call('GET', '/activity?type=pump&limit=3', { token: viewer })
check('activity filter', r.status === 200 && r.json.activity.every(a => a.type === 'pump'), r.json)

// --- roles
r = await call('POST', '/pumps/GARDEN', { token: viewer, body: { on: true } })
check('viewer cannot command -> 403', r.status === 403, r)
r = await call('GET', '/users', { token: viewer })
check('viewer cannot list users -> 403', r.status === 403, r)

// --- commands (admin)
r = await call('POST', '/pumps/garden', { token: admin, body: { on: 'yes' } })
check('pump bad body -> 400', r.status === 400, r)
r = await call('POST', '/pumps/FOO', { token: admin, body: { on: true } })
check('pump unknown -> 400', r.status === 400, r)
r = await call('POST', '/irrigation/start', { token: admin, body: { pipeId: 'C' } })
check('irrigation bad pipe -> 400', r.status === 400, r)
r = await call('POST', '/pumps/GARDEN', { token: admin, body: { on: true } })
check('pump GARDEN on -> 202 queued', r.status === 202 && r.json.command.status === 'PENDING', r)
const cmdPump = r.json.command?.id
check('deviceConnected=false reported', r.json.deviceConnected === false, r.json)
r = await call('PATCH', '/garden/mode', { token: admin, body: { mode: 'MANUAL' } })
const cmdMode = r.json.command?.id
check('garden mode -> 202', r.status === 202, r)
r = await call('POST', '/irrigation/start', { token: admin, body: { pipeId: 'A', durationSeconds: 60 } })
check('manual irrigation -> 202', r.status === 202, r)
const cmdIrr = r.json.command?.id
r = await call('POST', '/irrigation/stop', { token: admin })
check('stop -> 202', r.status === 202, r)

// --- device: auth + heartbeat + commands
r = await call('GET', '/device/commands/pending', { headers: { 'X-Device-Key': 'nope' } })
check('device bad key -> 401', r.status === 401, r)
r = await call('POST', '/device/heartbeat', { headers: dev, body: { ip: '192.168.1.50' } })
check('heartbeat reports pending count', r.status === 200 && r.json.pendingCommands === 4, r.json)
r = await call('GET', '/device/commands/pending', { headers: dev })
check('pending claims 4 commands in id order', r.json.commands?.length === 4 && r.json.commands[0].status === 'SENT', r.json)
r = await call('GET', '/device/commands/pending', { headers: dev })
check('pending now empty (claimed once)', r.json.commands.length === 0, r.json)
r = await call('POST', `/device/commands/${cmdMode}/ack`, { headers: dev, body: { ok: true } })
check('ack mode ok', r.status === 200 && r.json.command.status === 'ACKED', r)
r = await call('POST', `/device/commands/${cmdMode}/ack`, { headers: dev, body: { ok: true } })
check('double ack -> 409', r.status === 409, r)
r = await call('POST', `/device/commands/${cmdPump}/ack`, { headers: dev, body: { ok: false, message: 'relay fault' } })
check('ack failed', r.json.command?.status === 'FAILED', r)
r = await call('GET', `/commands/${cmdPump}`, { token: viewer })
check('user polls command -> FAILED + message', r.json.command?.resultMessage === 'relay fault', r.json)
r = await call('GET', '/snapshot', { token: viewer })
check('snapshot: gardenMode MANUAL after ack, ESP online', r.json.system.gardenMode === 'MANUAL' && r.json.system.esp32.connected === true && r.json.system.esp32.detail === 'IP 192.168.1.50', r.json.system)

// --- device: readings
r = await call('POST', '/device/readings', { headers: dev, body: {} })
check('readings empty -> 400', r.status === 400, r)
r = await call('POST', '/device/readings', { headers: dev, body: {
  environment: { airTemp: { value: 27.5, quality: 'valid' }, airHumidity: { value: 140 } },
  hydro: { ph: { value: 6.1 }, tds: { value: 1250 }, waterTemp: { value: 24.2 }, reservoir: { levelPct: 15 },
           branches: { A: { flowLpm: 1.5, active: true }, B: { flowLpm: 1.4, active: true } } },
  garden: { toren: { levelPct: 80 }, rain: { detected: false, quality: 'valid' },
            zones: [ { id: 'A1', moisture: 61 }, { id: 'A2', moisture: 55 }, { id: 'A3', moisture: 10 }, { id: 'B1', moisture: 58 }, { id: 'B2', moisture: null } ] },
} })
check('readings 201, A3 ignored', r.status === 201 && r.json.ignoredZones[0] === 'A3' && r.json.stored.soil === 4 && r.json.stored.branches === 2, r)
r = await call('GET', '/snapshot', { token: viewer })
const s2 = r.json
check('snapshot reflects new ph/tds', s2.hydro.ph.value === 6.1 && s2.hydro.tds.value === 1250, s2.hydro.ph)
check('humidity 140 out-of-range -> null/error (batch not rejected)', s2.environment.airHumidity.value === null && s2.environment.airHumidity.quality === 'error', s2.environment)
check('reservoir 15% -> LOW + status warning', s2.hydro.reservoir.levelState === 'LOW' && s2.hydro.status === 'warning', s2.hydro)
check('toren 80 -> OK', s2.garden.toren.levelState === 'OK', s2.garden.toren)
check('RESERVOIR_LOW alert auto-raised (previous one was resolved)', s2.alerts.some(a => a.id === 'RESERVOIR_LOW'), s2.alerts.map(a => a.id))
check('SOIL_ERR_M4 still single active alert', s2.alerts.filter(a => a.id === 'SOIL_ERR_M4').length === 1, s2.alerts.map(a => a.id))
r = await call('POST', '/device/readings', { headers: dev, body: { hydro: { reservoir: { levelPct: 70 } }, garden: { zones: [{ id: 'B2', moisture: 44 }] } } })
r = await call('GET', '/alerts?status=active', { token: viewer })
check('alerts auto-clear: RESERVOIR_LOW + SOIL_ERR_M4 resolved', !r.json.alerts.some(a => ['RESERVOIR_LOW', 'SOIL_ERR_M4'].includes(a.code)), r.json.alerts.map(a => a.code))

// --- safety: stale/low toren
r = await call('POST', '/device/readings', { headers: dev, body: { garden: { toren: { levelPct: 10 } } } })
r = await call('POST', '/pumps/GARDEN', { token: admin, body: { on: true } })
check('GARDEN pump ON blocked when toren low -> 409', r.status === 409, r)
r = await call('POST', '/pumps/GARDEN', { token: admin, body: { on: false } })
check('GARDEN pump OFF never blocked -> 202', r.status === 202, r)
r = await call('POST', '/irrigation/start-cycle', { token: admin, body: {} })
check('start-cycle blocked when toren low -> 409', r.status === 409, r)
await call('POST', '/device/readings', { headers: dev, body: { garden: { toren: { levelPct: 80 } } } })

// --- device: events / full cycle lifecycle
r = await call('POST', '/device/events', { headers: dev, body: { events: [{ type: 'NOPE' }] } })
check('unknown event -> 400', r.status === 400, r)
r = await call('POST', '/device/events', { headers: dev, body: { events: [
  { type: 'PUMP', pump: 'GARDEN', on: true },
  { type: 'CYCLE_START', trigger: 'MANUAL', commandId: cmdIrr, pipes: [{ pipeId: 'A', plannedDurationS: 60, reason: 'manual' }, { pipeId: 'B', plannedDurationS: 60 }] },
  { type: 'PIPE_START', pipeId: 'A' },
] } })
check('events: cycle started', r.status === 200 && r.json.results[1].applied === true, r)
r = await call('POST', '/device/events', { headers: dev, body: { events: [{ type: 'PUMP', pump: 'GARDEN', on: true }] } })
check('duplicate pump event deduped', r.json.results[0].applied === false, r.json)
r = await call('GET', '/irrigation/cycles/current', { token: viewer })
check('current cycle: A RUNNING, B QUEUED, requested_by admin', r.json.running && r.json.cycle.pipes[0].status === 'RUNNING' && r.json.cycle.pipes[1].status === 'QUEUED' && r.json.cycle.requestedByUsername === 'admin', r.json)
r = await call('GET', '/snapshot', { token: viewer })
check('snapshot: cycle running, valve A open, B queued, pump on', r.json.garden.cycle.running && r.json.garden.pipes[0].valveOpen && r.json.garden.pipes[1].queueState === 'queued' && r.json.garden.pumpGarden.on === true && r.json.garden.cycle.phase === 'watering', r.json.garden.cycle)
r = await call('POST', '/irrigation/start', { token: admin, body: { pipeId: 'B' } })
check('start while running -> 409', r.status === 409, r)
r = await call('POST', '/device/events', { headers: dev, body: { events: [
  { type: 'PIPE_END', pipeId: 'A', status: 'COMPLETED' },
  { type: 'PIPE_START', pipeId: 'B' },
  { type: 'CYCLE_END', status: 'ABORTED', note: 'stopped by user' },
  { type: 'PUMP', pump: 'GARDEN', on: false },
] } })
check('events: end cycle', r.status === 200, r)
r = await call('GET', '/irrigation/cycles?limit=1', { token: viewer })
check('cycle ABORTED, A COMPLETED, B ABORTED', r.json.cycles[0].status === 'ABORTED' && r.json.cycles[0].pipes[0].status === 'COMPLETED' && r.json.cycles[0].pipes[1].status === 'ABORTED', r.json.cycles[0])
r = await call('POST', '/device/events', { headers: dev, body: { events: [{ type: 'ALERT_RAISE', code: 'TEST', level: 'warning', title: 't', message: 'm' }, { type: 'ALERT_CLEAR', code: 'TEST' }, { type: 'LOG', category: 'sensor', message: 'hello' }] } })
check('alert raise/clear + log events', r.status === 200 && r.json.results.every(x => x.applied), r.json)
r = await call('POST', '/device/events', { headers: dev, body: { events: [{ type: 'PUMP', pump: 'CIRC', on: false }, { type: 'PUMP', pump: 'NOPE', on: true }] } })
check('bad event rolls back whole batch', r.status === 400, r)
r = await call('GET', '/pumps', { token: viewer })
check('...CIRC unchanged (still on)', r.json.CIRC.on === true, r.json.CIRC)

// --- alerts ack
r = await call('POST', `/alerts/${m4Alert.id}/ack`, { token: admin })
check('ack alert', r.status === 200 && r.json.alert.acknowledgedAt, r)
r = await call('POST', `/alerts/999999/ack`, { token: admin })
check('ack missing alert -> 404', r.status === 404, r)

// --- users
r = await call('POST', '/users', { token: admin, body: { username: 'op1', password: 'secret123', name: 'Operator' } })
check('create user', r.status === 201 && r.json.user.role === 'VIEWER' && !('password_hash' in r.json.user), r)
const uid = r.json.user?.id
r = await call('POST', '/users', { token: admin, body: { username: 'op1', password: 'secret123', name: 'Dup' } })
check('duplicate username -> 409', r.status === 409, r)
r = await call('POST', '/users', { token: admin, body: { username: 'x', password: 'short', name: 'X' } })
check('weak input -> 400', r.status === 400, r)
r = await call('PATCH', `/users/${uid}`, { token: admin, body: { role: 'ADMIN' } })
check('promote user', r.json.user?.role === 'ADMIN', r)
r = await call('PATCH', `/users/${uid}/password`, { token: admin, body: { password: 'newpass456' } })
check('reset password -> 204', r.status === 204, r)
r = await call('POST', '/auth/login', { body: { username: 'op1', password: 'newpass456' } })
check('login with new password', r.status === 200, r)
const adminId = (await call('GET', '/auth/me', { token: admin })).json.user.id
r = await call('PATCH', `/users/${adminId}`, { token: admin, body: { isActive: false } })
check('admin cannot deactivate self -> 400', r.status === 400, r)
r = await call('PATCH', `/users/${uid}`, { token: admin, body: { isActive: false } })
const op1tok = (await call('POST', '/auth/login', { body: { username: 'op1', password: 'newpass456' } }))
check('deactivated user cannot login', op1tok.status === 401, op1tok)

// --- misc
r = await call('POST', '/auth/logout', { token: viewer })
check('logout -> 204', r.status === 204, r)
r = await call('GET', '/nope', { token: viewer })
check('unknown route -> 404 json', r.status === 404 && r.json.error, r)
const raw = await fetch(B + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad' })
check('malformed JSON -> 400', raw.status === 400, raw.status)

console.log(`\n${pass} passed, ${fail} failed`)
