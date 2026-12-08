// ============================================================
// MESIN SIMULASI - sumber data DEMO untuk seluruh dashboard.
// Kelak bisa diganti dengan data MQTT/backend di services/,
// tanpa mengubah komponen UI sama sekali.
// ============================================================
import { createInitialSnapshot, THRESHOLDS } from '../data/mockData'
import { generateHistory } from '../utils/sensorHistory'
import {
  canCommand,
  evaluateInterlocks,
  levelState,
  pipeNeedsWater,
  torenLevelState,
} from '../utils/safetyRules'

const TICK_MS = THRESHOLDS.sensorTickMs
const HISTORY_CAP = 1500
const ACTIVITY_CAP = 40

const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
const walk = (v, step, min, max) => clamp(v + (Math.random() * 2 - 1) * step, min, max)
const r1 = (v) => Math.round(v * 10) / 10

export function createEngine() {
  let state = createInitialSnapshot()
  let history = generateHistory()
  let timer = null
  let seq = 0
  const listeners = new Set()
  const startedAt = Date.now()

  // timestamp kemunculan pertama setiap alert (agar tidak kedip-kedip)
  const alertFirstSeen = {}
  state.alerts.forEach((a) => {
    alertFirstSeen[a.id] = a.ts
  })

  let humidityStaleTicks = 0
  let lastSoilB2 = 42

  // ---------- util ----------
  const emit = () => {
    listeners.forEach((cb) => cb(state, history))
  }

  const pushActivity = (type, message) => {
    seq += 1
    state.activity = [
      { id: `act-${seq}`, ts: Date.now(), type, message },
      ...state.activity,
    ].slice(0, ACTIVITY_CAP)
  }

  const flagsOf = (s) => ({
    circ: s.hydro.pumpCirc.on,
    refill: s.hydro.pumpRefill.on,
    gardenPump: s.garden.pumpGarden.on,
    rain: s.garden.rain.detected,
    soilB2: s.garden.zones.find((z) => z.id === 'B2')?.quality,
    humidity: s.environment.airHumidity.quality,
    mode: s.system.gardenMode,
    toren: s.garden.toren.levelState,
    reservoir: s.hydro.reservoir.levelState,
  })

  const detectTransitions = (prev, next) => {
    if (prev.circ !== next.circ) {
      pushActivity('pump', `Pompa sirkulasi hidroponik ${next.circ ? 'dinyalakan' : 'dihentikan'} (simulasi)`)
    }
    if (prev.refill !== next.refill) {
      pushActivity('pump', `Pompa refill reservoir ${next.refill ? 'dinyalakan' : 'berhenti'} (simulasi)`)
    }
    if (prev.gardenPump !== next.gardenPump) {
      pushActivity('pump', `Pompa irigasi taman ${next.gardenPump ? 'dinyalakan' : 'dihentikan'} (simulasi)`)
    }
    if (prev.rain !== next.rain) {
      pushActivity('sensor', next.rain ? 'Sensor hujan mendeteksi hujan' : 'Sensor hujan: tidak ada hujan')
    }
    if (prev.soilB2 !== next.soilB2) {
      pushActivity(
        'sensor',
        next.soilB2 === 'error'
          ? 'Sensor kelembapan M4 (Garden B2) berubah menjadi ERROR'
          : 'Sensor kelembapan M4 (Garden B2) kembali valid',
      )
    }
    if (prev.humidity !== next.humidity) {
      pushActivity(
        'sensor',
        next.humidity === 'stale'
          ? 'Kelembapan udara ditandai STALE (data belum diperbarui)'
          : 'Kelembapan udara kembali valid',
      )
    }
    if (prev.mode !== next.mode) {
      pushActivity('system', `Mode kontrol taman diubah ke ${next.mode}`)
    }
    if (prev.toren !== next.toren) {
      pushActivity(
        'pump',
        next.toren === 'LOW'
          ? 'Toren air bersih rendah - irigasi & refill diblokir'
          : next.toren === 'HIGH'
            ? 'Toren air bersih mencapai penuh'
            : 'Level toren air bersih kembali aman',
      )
    }
    if (prev.reservoir !== next.reservoir) {
      pushActivity(
        'pump',
        next.reservoir === 'LOW'
          ? 'Reservoir nutrisi di bawah minimum - pompa sirkulasi diblokir'
          : next.reservoir === 'HIGH'
            ? 'Reservoir nutrisi penuh - refill berhenti'
            : 'Level reservoir nutrisi kembali aman',
      )
    }
  }

  // ---------- alert turunan ----------
  const rebuildAlerts = () => {
    const now = Date.now()
    const list = []
    const add = (id, level, title, message) => {
      if (!alertFirstSeen[id]) alertFirstSeen[id] = now
      list.push({ id, level, title, message, ts: alertFirstSeen[id] })
    }

    const res = state.hydro.reservoir.levelState
    const toren = state.garden.toren.levelState

    if (res === 'LOW') {
      add('RES_LOW', 'danger', 'Reservoir nutrisi di bawah minimum', 'Pompa sirkulasi diblokir sampai level reservoir aman.')
    }
    if (res === 'HIGH') {
      add('RES_HIGH', 'warning', 'Reservoir nutrisi mencapai maksimum', 'Pompa refill berhenti otomatis.')
    }
    if (toren === 'LOW') {
      add('TOREN_LOW', 'danger', 'Toren air bersih rendah', 'Irigasi taman dan refill diblokir sampai toren terisi.')
    }
    if (state.garden.rain.detected && state.garden.rain.quality === 'valid') {
      add('RAIN', 'warning', 'Sensor hujan aktif', 'Penyiraman taman ditahan selama hujan terdeteksi.')
    }

    state.garden.zones.forEach((z) => {
      // Hanya zona yang benar-benar punya sensor yang bisa error
      if (z.sensorId && z.quality !== 'valid') {
        add(
          `SOIL_ERR_${z.sensorId}`,
          'danger',
          `Sensor kelembapan ${z.sensorId} tidak valid`,
          `${z.label} tidak dievaluasi untuk keputusan penyiraman (ikut tersiram bila pipa induknya aktif).`,
        )
      }
    })

    if (state.hydro.ph.quality === 'valid' && state.hydro.ph.value !== null) {
      if (state.hydro.ph.value < THRESHOLDS.phOkMin || state.hydro.ph.value > THRESHOLDS.phOkMax) {
        add('PH_RANGE', 'warning', 'pH di luar rentang', `pH ${state.hydro.ph.value} di luar rentang ${THRESHOLDS.phOkMin}-${THRESHOLDS.phOkMax} (konfigurabel).`)
      }
    }
    if (state.hydro.tds.quality === 'valid' && state.hydro.tds.value !== null) {
      if (state.hydro.tds.value < THRESHOLDS.tdsOkMin || state.hydro.tds.value > THRESHOLDS.tdsOkMax) {
        add('TDS_RANGE', 'warning', 'TDS di luar rentang', `TDS ${state.hydro.tds.value} ppm di luar rentang ${THRESHOLDS.tdsOkMin}-${THRESHOLDS.tdsOkMax} (konfigurabel).`)
      }
    }

    add('DEMO_MODE', 'info', 'Berjalan dalam mode DEMO', 'Seluruh data dan kontrol adalah simulasi frontend, bukan perangkat sungguhan.')

    const order = { danger: 0, warning: 1, info: 2 }
    list.sort((a, b) => order[a.level] - order[b.level] || a.ts - b.ts)
    state.alerts = list.slice(0, 10)
  }

  // ---------- util pipa ----------
  const pipeById = (id) => state.garden.pipes.find((p) => p.id === id)
  const pipeZones = (pipeId) => state.garden.zones.filter((z) => z.pipeId === pipeId)

  // Siram semua zona valid di satu pipa (1 jalur = 3 nozel bersamaan)
  const boostPipe = (pipeId, amount) => {
    pipeZones(pipeId).forEach((z) => {
      if (z.quality === 'valid' && z.moisture !== null) {
        z.moisture = clamp(Math.round((z.moisture + amount) * 10) / 10, 0, 90)
      }
    })
  }

  const closeAllPipes = () => {
    state.garden.pipes.forEach((p) => {
      p.valveOpen = false
      if (p.queueState !== 'idle') p.queueState = 'idle'
    })
    state.garden.pumpGarden.on = false
  }

  // Sinkronkan status pompa taman seketika saat valve berubah
  // (tick berikutnya akan menimpanya dengan nilai interlock terkini)
  const syncGardenPump = () => {
    state.garden.pumpGarden.on = state.garden.pipes.some((p) => p.valveOpen)
  }

  // ---------- siklus penyiraman berurutan (per pipa) ----------
  const startPipe = (index, reason = 'otomatis') => {
    const pipe = state.garden.pipes[index]
    pipe.queueState = 'watering'
    pipe.valveOpen = true
    state.garden.cycle.running = true
    state.garden.cycle.phase = 'watering'
    state.garden.cycle.currentIndex = index
    state.garden.cycle.zoneProgress = 0
    if (!state.garden.cycle.startedAt) state.garden.cycle.startedAt = Date.now()
    syncGardenPump()
    pushActivity(
      'garden',
      `${pipe.label} mulai disiram - nozel ${pipe.zones.join(', ')} (${reason})`,
    )
  }

  const resetCycle = (message) => {
    const cyc = state.garden.cycle
    closeAllPipes()
    cyc.running = false
    cyc.phase = 'idle'
    cyc.currentIndex = null
    cyc.zoneProgress = 0
    cyc.pauseProgress = 0
    cyc.startedAt = null
    if (message) pushActivity('garden', message)
  }

  const finishCycle = () => {
    const cyc = state.garden.cycle
    resetCycle('Siklus penyiraman selesai - semua valve pipa kembali tertutup')
    cyc.lastCycleAt = Date.now()
    cyc.nextCycleAt = Date.now() + THRESHOLDS.cycleIntervalMs
  }

  const beginCycleIfDue = (now) => {
    const cyc = state.garden.cycle
    if (now < cyc.nextCycleAt) return

    // pertahanan: jangan pernah menimpa penyiraman yang sedang berjalan
    if (state.garden.manual.pipeId || state.garden.pipes.some((p) => p.valveOpen)) return

    const interlock = evaluateInterlocks(state)
    if (!interlock.allowGarden) {
      cyc.nextCycleAt = now + 20000
      return
    }

    const waiting = []
    state.garden.pipes.forEach((p, i) => {
      if (pipeNeedsWater(state, p)) {
        waiting.push(i)
        p.queueState = 'waiting'
      } else {
        p.queueState = 'idle'
      }
    })

    if (waiting.length === 0) {
      pushActivity('garden', 'Siklus dilewati: tidak ada pipa dengan zona kering')
      cyc.nextCycleAt = now + THRESHOLDS.cycleIntervalMs
      return
    }

    pushActivity(
      'garden',
      `Siklus penyiraman dimulai - ${waiting.length} pipa menunggu giliran`,
    )
    startPipe(waiting[0], 'jadwal otomatis')
  }

  // ---------- tick utama ----------
  const tick = () => {
    const now = Date.now()
    const dt = TICK_MS / 1000
    const prev = flagsOf(state)

    // 1. sensor lingkungan
    state.environment.airTemp.value = r1(
      walk(state.environment.airTemp.value, 0.18, THRESHOLDS.airTempMin, THRESHOLDS.airTempMax),
    )
    if (humidityStaleTicks > 0) {
      humidityStaleTicks -= 1
      if (humidityStaleTicks === 0) state.environment.airHumidity.quality = 'valid'
    } else if (Math.random() < 0.012) {
      state.environment.airHumidity.quality = 'stale'
      humidityStaleTicks = 4
    }
    if (state.environment.airHumidity.quality === 'valid') {
      state.environment.airHumidity.value = r1(
        walk(state.environment.airHumidity.value, 0.7, THRESHOLDS.airHumMin, THRESHOLDS.airHumMax),
      )
    }

    // 2. sensor hidroponik
    state.hydro.ph.value = r1(
      walk(state.hydro.ph.value, 0.05, 5.2, 6.8),
    )
    state.hydro.tds.value = Math.round(
      walk(state.hydro.tds.value, 18, 850, 1550),
    )
    state.hydro.waterTemp.value = r1(
      walk(state.hydro.waterTemp.value, 0.12, THRESHOLDS.waterTempMin, THRESHOLDS.waterTempMax),
    )

    // 3. sensor kelembapan tanah (M4/B2 sengaja dibuat error periodik)
    const elapsedSec = Math.floor((now - startedAt) / 1000)
    const b2 = state.garden.zones.find((z) => z.id === 'B2')
    if (b2) {
      const desired = elapsedSec % 150 < 60 ? 'error' : 'valid'
      if (desired !== b2.quality) {
        b2.quality = desired
        b2.moisture = desired === 'valid' ? lastSoilB2 : null
      } else if (desired === 'valid') {
        b2.moisture = Math.round(walk(b2.moisture ?? lastSoilB2, 0.6, 15, 90))
        lastSoilB2 = b2.moisture
      }
    }
    // zona pada pipa yang sedang menyiram tidak mendapat drift pengeringan
    const activePipeIds = new Set(
      state.garden.pipes.filter((p) => p.valveOpen).map((p) => p.id),
    )
    state.garden.zones.forEach((z) => {
      if (z.id === 'B2') return
      if (activePipeIds.has(z.pipeId)) return
      if (z.quality === 'valid' && z.moisture !== null) {
        z.moisture = Math.round(walk(z.moisture, 0.35, 15, 90))
      }
    })

    // 4. sensor hujan (jarang berubah - untuk mendemonstrasikan interlock)
    if (!state.garden.rain.detected && Math.random() < 0.002) {
      state.garden.rain.detected = true
    } else if (state.garden.rain.detected && Math.random() < 0.05) {
      state.garden.rain.detected = false
    }

    // 5. fisika level air
    const res = state.hydro.reservoir
    const toren = state.garden.toren
    const gardenActive = state.garden.pipes.some((p) => p.valveOpen)
    if (state.hydro.pumpCirc.on) res.levelPct = clamp(res.levelPct - 0.45, 0, 100)
    if (state.hydro.pumpRefill.on) res.levelPct = clamp(res.levelPct + 4.05, 0, 100)
    // Toren diisi dari suplai air eksternal (float valve simulasi) dan dikuras
    // saat refill / irigasi berjalan.
    let torenDelta = 0
    if (toren.levelPct < 95) torenDelta += 0.15
    if (state.hydro.pumpRefill.on) torenDelta -= 0.3
    if (gardenActive) torenDelta -= 0.25
    toren.levelPct = clamp(toren.levelPct + torenDelta, 0, 100)
    res.levelPct = Math.round(res.levelPct * 10) / 10
    toren.levelPct = Math.round(toren.levelPct * 10) / 10
    res.levelState = levelState(res.levelPct)
    toren.levelState = torenLevelState(toren.levelPct)

    // 6. interlock + kendali pompa otomatis
    const interlock = evaluateInterlocks(state)

    const circ = state.hydro.pumpCirc
    if (!interlock.allowCirc) {
      circ.on = false
      circ.manual = false
      circ.blocked = true
      circ.reason = interlock.reasons.circ || null
    } else {
      circ.blocked = false
      circ.reason = null
      if (!circ.manual) circ.on = true
    }

    const refill = state.hydro.pumpRefill
    if (!interlock.allowRefill) {
      refill.on = false
      refill.blocked = true
      refill.reason = interlock.reasons.refill || null
    } else {
      refill.blocked = false
      refill.reason = null
      if (res.levelPct < THRESHOLDS.refillStartPct) refill.on = true
      else if (res.levelPct >= THRESHOLDS.reservoirHighPct) refill.on = false
    }

    state.hydro.branches.A = {
      flowLpm: circ.on ? r1(1.5 + (Math.random() - 0.5) * 0.2) : 0,
      active: circ.on,
    }
    state.hydro.branches.B = {
      flowLpm: circ.on ? r1(1.4 + (Math.random() - 0.5) * 0.2) : 0,
      active: circ.on,
    }

    // 7. siklus penyiraman berurutan (mode AUTO)
    const cyc = state.garden.cycle
    const gardenPump = state.garden.pumpGarden
    if (state.system.gardenMode !== 'AUTO' && cyc.running) {
      resetCycle('Siklus dihentikan karena perpindahan mode')
      cyc.nextCycleAt = Date.now() + THRESHOLDS.cycleIntervalMs
    }

    if (state.system.gardenMode === 'AUTO') {
      if (cyc.running) {
        if (cyc.phase === 'watering') {
          const pipe = state.garden.pipes[cyc.currentIndex]
          if (pipe) {
            boostPipe(pipe.id, 1.6 * dt * 3)
            cyc.zoneProgress += dt
            if (cyc.zoneProgress >= THRESHOLDS.pipeWaterSecondsDemo) {
              pipe.valveOpen = false
              pipe.queueState = 'done'
              pushActivity('garden', `${pipe.label} selesai disiram`)
              cyc.phase = 'pause'
              cyc.pauseProgress = 0
              cyc.currentIndex = null
            }
          }
        } else if (cyc.phase === 'pause') {
          cyc.pauseProgress += dt
          if (cyc.pauseProgress >= THRESHOLDS.pipePauseSecondsDemo) {
            const next = state.garden.pipes.findIndex((p) => p.queueState === 'waiting')
            if (next >= 0) startPipe(next, 'giliran berikutnya')
            else finishCycle()
          }
        }
      } else {
        beginCycleIfDue(now)
      }
    }

    // 8. penyiraman manual (mode MANUAL, satu pipa dalam satu waktu)
    const manual = state.garden.manual
    if (manual.pipeId) {
      const pipe = pipeById(manual.pipeId)
      if (pipe) {
        boostPipe(pipe.id, 1.6 * dt * 3)
        manual.progress += dt
        if (manual.progress >= THRESHOLDS.pipeWaterSecondsDemo) {
          pipe.valveOpen = false
          pipe.queueState = 'idle'
          manual.pipeId = null
          manual.progress = 0
          pushActivity('garden', `Penyiraman manual ${pipe.label} selesai`)
        }
      } else {
        manual.pipeId = null
        manual.progress = 0
      }
    }

    // 9. status pompa taman
    gardenPump.on = state.garden.pipes.some((p) => p.valveOpen)
    gardenPump.blocked = !interlock.allowGarden
    gardenPump.reason = interlock.allowGarden ? null : interlock.reasons.garden || null

    // 10. transisi + alert + histori
    const next = flagsOf(state)
    detectTransitions(prev, next)
    rebuildAlerts()

    appendHistory(now)

    state.system.lastUpdate = now
    state.meta.generatedAt = now
    emit()
  }

  const appendHistory = (now) => {
    const push = (arr, v) => {
      if (v === null || v === undefined) return
      arr.push({ t: now, v })
      if (arr.length > HISTORY_CAP) arr.shift()
    }
    push(history.ph, state.hydro.ph.value)
    push(history.tds, state.hydro.tds.value)
    push(history.waterTemp, state.hydro.waterTemp.value)
    push(history.airTemp, state.environment.airTemp.value)
    push(history.airHumidity, state.environment.airHumidity.value)
    state.garden.zones.forEach((z) => {
      if (z.quality === 'valid') push(history.soil[z.id], z.moisture)
    })
  }

  // ---------- perintah kontrol ----------
  const applyCommand = (cmd) => {
    const check = canCommand(state, cmd)
    if (!check.allowed) {
      pushActivity('control', `Perintah ditolak: ${check.reason}`)
      rebuildAlerts()
      emit()
      return { ok: false, message: check.reason }
    }

    switch (cmd.type) {
      case 'pipeWater': {
        const pipe = pipeById(cmd.pipeId)
        state.garden.manual.pipeId = pipe.id
        state.garden.manual.progress = 0
        pipe.valveOpen = true
        pipe.queueState = 'watering'
        syncGardenPump()
        pushActivity(
          'garden',
          `Penyiraman manual dimulai pada ${pipe.label} (nozel ${pipe.zones.join(', ')})`,
        )
        break
      }
      case 'pipeStop': {
        const pipe = pipeById(cmd.pipeId)
        pipe.valveOpen = false
        pipe.queueState = 'idle'
        state.garden.manual.pipeId = null
        state.garden.manual.progress = 0
        syncGardenPump()
        pushActivity('garden', `Penyiraman manual dihentikan pada ${pipe.label}`)
        break
      }
      case 'mode': {
        if (state.garden.manual.pipeId) {
          const mPipe = pipeById(state.garden.manual.pipeId)
          if (mPipe) {
            mPipe.valveOpen = false
            mPipe.queueState = 'idle'
          }
          state.garden.manual.pipeId = null
          state.garden.manual.progress = 0
          syncGardenPump()
          pushActivity('garden', 'Penyiraman manual dihentikan saat perpindahan mode')
        }
        state.system.gardenMode = cmd.mode
        pushActivity('system', `Mode kontrol taman diubah ke ${cmd.mode}`)
        if (cmd.mode === 'AUTO') {
          state.garden.cycle.nextCycleAt = Date.now() + 15000
        }
        break
      }
      case 'cycleStart': {
        state.garden.cycle.nextCycleAt = Date.now()
        beginCycleIfDue(Date.now())
        break
      }
      case 'cycleStop': {
        resetCycle('Siklus penyiraman dihentikan secara manual')
        state.garden.cycle.nextCycleAt = Date.now() + THRESHOLDS.cycleIntervalMs
        break
      }
      case 'pumpCirc': {
        const circ = state.hydro.pumpCirc
        circ.manual = true
        circ.on = cmd.action === 'on'
        pushActivity('pump', `Pompa sirkulasi diubah ke ${circ.on ? 'ON' : 'OFF'} secara manual`)
        break
      }
      default:
        break
    }

    rebuildAlerts()
    emit()
    return { ok: true, message: 'Perintah diterima (simulasi)' }
  }

  // ---------- siklus hidup ----------
  const subscribe = (cb) => {
    listeners.add(cb)
    return () => listeners.delete(cb)
  }

  const start = () => {
    if (timer) return
    timer = setInterval(tick, TICK_MS)
  }

  const stop = () => {
    if (timer) clearInterval(timer)
    timer = null
  }

  return {
    getState: () => state,
    getHistory: () => history,
    subscribe,
    start,
    stop,
    applyCommand,
  }
}
