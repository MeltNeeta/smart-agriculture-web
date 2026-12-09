import { asyncHandler } from '../utils.js'
import { bus } from '../services/eventBus.js'
import { buildSnapshot } from '../services/snapshotService.js'

// GET /api/stream?token=<jwt>  - Server-Sent Events. Pushes a full snapshot on connect
// and again (throttled to ~2/s) whenever the ESP32 or a user changes something.
const clients = new Set()
let timer = null

const frame = (event, data) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`

bus.onChanged(() => {
  if (clients.size === 0 || timer) return
  timer = setTimeout(async () => {
    timer = null
    try {
      const payload = frame('snapshot', await buildSnapshot())
      for (const res of clients) res.write(payload)
    } catch (err) {
      console.error('SSE broadcast failed:', err.message)
    }
  }, 500)
})

// Periodic refresh so "ESP32 disconnected" shows up even when no data arrives.
setInterval(() => clients.size && bus.changed(), 10_000).unref()

export const stream = asyncHandler(async (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no', // disable proxy buffering (nginx)
  })
  res.flushHeaders()
  res.write('retry: 3000\n\n')

  clients.add(res)
  const ping = setInterval(() => res.write(': ping\n\n'), 25_000)
  req.on('close', () => {
    clearInterval(ping)
    clients.delete(res)
  })

  res.write(frame('snapshot', await buildSnapshot()))
})
