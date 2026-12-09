import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.js'
import { deviceAuth } from '../middleware/deviceAuth.js'
import { rateLimit } from '../middleware/rateLimit.js'
import * as auth from '../controllers/authController.js'
import * as dashboard from '../controllers/dashboardController.js'
import * as readings from '../controllers/readingsController.js'
import * as pumps from '../controllers/pumpController.js'
import * as garden from '../controllers/gardenController.js'
import * as irrigation from '../controllers/irrigationController.js'
import * as alerts from '../controllers/alertController.js'
import * as activity from '../controllers/activityController.js'
import * as commands from '../controllers/commandController.js'
import * as stream from '../controllers/streamController.js'
import * as device from '../controllers/deviceController.js'
import * as users from '../controllers/userController.js'

const router = Router()
const admin = requireRole('ADMIN')

// ---- ESP32 (X-Device-Key) ----------------------------------------------------
const deviceRouter = Router()
deviceRouter.use(deviceAuth)
deviceRouter.post('/readings', device.postReadings)
deviceRouter.post('/events', device.postEvents)
deviceRouter.post('/heartbeat', device.heartbeat)
deviceRouter.get('/commands/pending', device.pendingCommands)
deviceRouter.post('/commands/:id/ack', device.ackCommand)
router.use('/device', deviceRouter)

// ---- Public ----------------------------------------------------------------
router.get('/health', dashboard.getHealth)
router.post(
  '/auth/login',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 10, key: (req) => `${req.ip}:${req.body?.username ?? ''}` }),
  auth.login,
)

// ---- SSE (EventSource can't send headers, so it also accepts ?token=) --------
router.get('/stream', authenticate({ allowQueryToken: true }), stream.stream)

// ---- Everything below needs a logged-in user ---------------------------------
router.use(authenticate())

router.post('/auth/logout', auth.logout)
router.get('/auth/me', auth.me)

// Reads (ADMIN + VIEWER)
router.get('/snapshot', dashboard.getSnapshot)
router.get('/config', dashboard.getConfig)
router.get('/readings/history', readings.getHistory)
router.get('/pumps', pumps.listPumps)
router.get('/irrigation/cycles', irrigation.listCycles)
router.get('/irrigation/cycles/current', irrigation.getCurrentCycle)
router.get('/alerts', alerts.listAlerts)
router.get('/activity', activity.listActivity)
router.get('/commands/:id', commands.getCommand)

// Commands to the device (ADMIN)
router.patch('/garden/mode', admin, garden.setMode)
router.post('/pumps/:pump', admin, pumps.setPump)
router.post('/irrigation/start', admin, irrigation.startManual)
router.post('/irrigation/start-cycle', admin, irrigation.startCycle)
router.post('/irrigation/stop', admin, irrigation.stop)
router.post('/alerts/:id/ack', admin, alerts.acknowledgeAlert)

// User management (ADMIN)
router.get('/users', admin, users.listUsers)
router.post('/users', admin, users.createUser)
router.patch('/users/:id', admin, users.updateUser)
router.patch('/users/:id/password', admin, users.resetPassword)

export default router
