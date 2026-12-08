// ============================================================
// LAYANAN DATA PUBLIK - satu-satunya pintu data untuk UI.
// Saat ini memakai simulasi (mock). Nanti diganti dengan
// implementasi MQTT/backend tanpa mengubah komponen.
// ============================================================
import { createEngine } from './simulationEngine'

const engine = createEngine()
let running = false

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export function subscribeToSystem(callback) {
  return engine.subscribe(callback)
}

export function getSnapshot() {
  return engine.getState()
}

export function getHistory() {
  return engine.getHistory()
}

export async function fetchInitialData() {
  await delay(400)
  return { snapshot: engine.getState(), history: engine.getHistory() }
}

export async function sendCommand(command) {
  await delay(300)
  return engine.applyCommand(command)
}

export function ensureSimulationRunning() {
  if (running) return
  engine.start()
  running = true
}

export function stopSimulation() {
  engine.stop()
  running = false
}
