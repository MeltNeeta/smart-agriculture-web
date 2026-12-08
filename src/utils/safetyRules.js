// ============================================================
// ATURAN KESELAMATAN FRONTEND
// Dipetakan dari iot/safety.py (interlock firmware) agar kontrol
// simulasi di web tidak pernah melanggar aturan keselamatan.
// ============================================================
import { THRESHOLDS } from '../data/mockData'

export function levelState(pct) {
  if (pct === null || pct === undefined) return null
  if (pct < THRESHOLDS.reservoirLowPct) return 'LOW'
  if (pct > THRESHOLDS.reservoirHighPct) return 'HIGH'
  return 'OK'
}

export function torenLevelState(pct) {
  if (pct === null || pct === undefined) return null
  if (pct < THRESHOLDS.torenLowPct) return 'LOW'
  if (pct > THRESHOLDS.torenHighPct) return 'HIGH'
  return 'OK'
}

export function soilStatus(pct, quality) {
  if (quality === 'none') {
    return { key: 'nosensor', label: 'Tanpa sensor', color: 'neutral' }
  }
  if (quality !== 'valid' || pct === null || pct === undefined) {
    return { key: 'unavailable', label: 'Tidak tersedia', color: 'danger' }
  }
  if (pct < THRESHOLDS.soilDryPct) return { key: 'dry', label: 'Kering', color: 'warning' }
  if (pct > THRESHOLDS.soilWetPct) return { key: 'wet', label: 'Basah', color: 'info' }
  return { key: 'normal', label: 'Normal', color: 'success' }
}

export function phStatus(value, quality) {
  if (quality !== 'valid' || value === null) return { key: 'unavailable', label: 'Tidak tersedia' }
  if (value < THRESHOLDS.phOkMin || value > THRESHOLDS.phOkMax) {
    return { key: 'warning', label: 'Di luar rentang' }
  }
  return { key: 'normal', label: 'Normal' }
}

export function tdsStatus(value, quality) {
  if (quality !== 'valid' || value === null) return { key: 'unavailable', label: 'Tidak tersedia' }
  if (value < THRESHOLDS.tdsOkMin || value > THRESHOLDS.tdsOkMax) {
    return { key: 'warning', label: 'Di luar rentang' }
  }
  return { key: 'normal', label: 'Normal' }
}

// ------------------------------------------------------------
// INTERLOCK - evaluasi setiap kondisi terhadap state terkini
// ------------------------------------------------------------
export function evaluateInterlocks(state) {
  const resState = state.hydro.reservoir.levelState
  const torenState = state.garden.toren.levelState
  const rain = state.garden.rain.detected && state.garden.rain.quality === 'valid'
  const reasons = {}

  const allowCirc = resState !== 'LOW'
  if (!allowCirc) {
    reasons.circ = 'Reservoir nutrisi di bawah minimum - pompa sirkulasi diblokir'
  }

  let allowRefill = resState !== 'HIGH'
  if (resState === 'HIGH') {
    reasons.refill = 'Reservoir nutrisi sudah mencapai maksimum - pompa refill berhenti'
  }
  if (torenState === 'LOW') {
    allowRefill = false
    reasons.refill = 'Toren air bersih rendah - pompa refill diblokir'
  }

  let allowGarden = torenState !== 'LOW'
  if (torenState === 'LOW') {
    reasons.garden = 'Toren air bersih rendah - irigasi diblokir'
  }
  if (rain) {
    allowGarden = false
    reasons.garden = 'Sensor hujan aktif - penyiraman ditahan'
  }

  return { allowCirc, allowRefill, allowGarden, reasons, rain }
}

// ------------------------------------------------------------
// KEPUTUSAN PENYIRAMAN PIPA
// Satu valve per pipa -> pipa disiram jika ada >=1 zona valid
// di pipa tersebut yang kering. Nozel lain di pipa yang sama
// ikut menyiram karena berbagi satu jalur.
// ------------------------------------------------------------
export function pipeNeedsWater(state, pipe) {
  return state.garden.zones.some(
    (z) =>
      z.pipeId === pipe.id &&
      z.quality === 'valid' &&
      z.moisture !== null &&
      z.moisture < THRESHOLDS.soilDryPct,
  )
}

export function pipeZoneLabels(state, pipeId) {
  return state.garden.zones.filter((z) => z.pipeId === pipeId).map((z) => z.id)
}

// ------------------------------------------------------------
// VALIDASI PERINTAH - dipanggil sebelum state diubah
// ------------------------------------------------------------
export function canCommand(state, cmd) {
  const interlock = evaluateInterlocks(state)
  const mode = state.system.gardenMode

  switch (cmd.type) {
    case 'pipeWater': {
      const pipe = state.garden.pipes.find((p) => p.id === cmd.pipeId)
      if (!pipe) return { allowed: false, reason: 'Pipa tidak ditemukan' }
      if (state.garden.cycle.running) {
        return { allowed: false, reason: 'Siklus penyiraman sedang berjalan - tunggu giliran selesai' }
      }
      const anyOpen = state.garden.pipes.some((p) => p.valveOpen)
      if (anyOpen || state.garden.manual.pipeId) {
        return { allowed: false, reason: 'Masih ada pipa yang disiram - satu pipa dalam satu waktu' }
      }
      if (mode !== 'MANUAL') {
        return { allowed: false, reason: 'Kontrol manual hanya tersedia saat mode MANUAL' }
      }
      if (!interlock.allowGarden) {
        return { allowed: false, reason: interlock.reasons.garden || 'Irigasi diblokir aturan keselamatan' }
      }
      if (pipe.valveOpen) {
        return { allowed: false, reason: `Valve ${pipe.label} sudah terbuka` }
      }
      return { allowed: true }
    }
    case 'pipeStop': {
      const pipe = state.garden.pipes.find((p) => p.id === cmd.pipeId)
      if (!pipe || !pipe.valveOpen) {
        return { allowed: false, reason: 'Tidak ada penyiraman aktif pada pipa tersebut' }
      }
      return { allowed: true }
    }
    case 'mode': {
      const next = cmd.mode
      if (!['AUTO', 'MANUAL'].includes(next)) return { allowed: false, reason: 'Mode tidak dikenal' }
      if (next === mode) return { allowed: false, reason: `Sudah dalam mode ${mode}` }
      return { allowed: true }
    }
    case 'cycleStart': {
      if (mode !== 'AUTO') {
        return { allowed: false, reason: 'Siklus otomatis hanya tersedia saat mode AUTO' }
      }
      if (state.garden.cycle.running) {
        return { allowed: false, reason: 'Siklus sedang berjalan' }
      }
      if (state.garden.manual.pipeId || state.garden.pipes.some((p) => p.valveOpen)) {
        return { allowed: false, reason: 'Masih ada penyiraman manual yang berjalan' }
      }
      if (!interlock.allowGarden) {
        return { allowed: false, reason: interlock.reasons.garden || 'Irigasi diblokir aturan keselamatan' }
      }
      const candidates = state.garden.pipes.filter((p) => pipeNeedsWater(state, p))
      if (candidates.length === 0) {
        return { allowed: false, reason: 'Tidak ada pipa dengan zona kering untuk disiram' }
      }
      return { allowed: true }
    }
    case 'cycleStop': {
      if (!state.garden.cycle.running) {
        return { allowed: false, reason: 'Tidak ada siklus yang sedang berjalan' }
      }
      return { allowed: true }
    }
    case 'pumpCirc': {
      const turningOn = cmd.action === 'on'
      if (turningOn && !interlock.allowCirc) {
        return { allowed: false, reason: interlock.reasons.circ || 'Pompa sirkulasi diblokir aturan keselamatan' }
      }
      return { allowed: true }
    }
    default:
      return { allowed: false, reason: 'Perintah tidak dikenal' }
  }
}
