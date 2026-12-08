import { useState } from 'react'
import { Droplets, ShieldAlert, Umbrella } from 'lucide-react'
import { SectionHeader } from '../components/common/SectionHeader'
import { InfoBanner } from '../components/common/InfoBanner'
import { ConfirmDialog } from '../components/common/ConfirmDialog'
import { GardenControls } from '../components/garden/GardenControls'
import { CycleProgress } from '../components/garden/CycleProgress'
import { PipeLayout } from '../components/garden/PipeLayout'
import { ZoneCard } from '../components/garden/ZoneCard'
import { useSystem } from '../hooks/systemContext'
import { useAuth } from '../hooks/authContext'
import { useToast } from '../hooks/useToast'
import { useClock } from '../hooks/useClock'
import { canCommand, evaluateInterlocks } from '../utils/safetyRules'
import { THRESHOLDS } from '../data/mockData'

export function GardenPage() {
  const { state, dispatch } = useSystem()
  const { hasControl } = useAuth()
  const toast = useToast()
  const now = useClock(1000)
  const [dialog, setDialog] = useState(null)
  const [busy, setBusy] = useState(false)

  const readOnly = !hasControl

  const { garden, system } = state
  const mode = system.gardenMode
  const interlock = evaluateInterlocks(state)
  const startCheck = canCommand(state, { type: 'cycleStart' })
  const rainActive = garden.rain.detected && garden.rain.quality === 'valid'

  const pipeCheck = (pipeId) => canCommand(state, { type: 'pipeWater', pipeId })

  const progressSource = mode === 'AUTO' ? garden.cycle.zoneProgress : garden.manual.progress

  const handleConfirm = async () => {
    if (!dialog || readOnly) return
    setBusy(true)

    let command = null
    let successMsg = ''
    if (dialog.kind === 'mode') command = { type: 'mode', mode: dialog.mode }
    else if (dialog.kind === 'start') command = { type: 'cycleStart' }
    else if (dialog.kind === 'stop') command = { type: 'cycleStop' }
    else if (dialog.kind === 'pipeWater') command = { type: 'pipeWater', pipeId: dialog.pipeId }
    else if (dialog.kind === 'pipeStop') command = { type: 'pipeStop', pipeId: dialog.pipeId }

    const result = await dispatch(command)
    setBusy(false)
    setDialog(null)

    if (result.ok) {
      if (dialog?.kind === 'mode') successMsg = `Mode kontrol diubah (simulasi)`
      else if (dialog?.kind === 'start') successMsg = 'Siklus penyiraman dimulai (simulasi)'
      else if (dialog?.kind === 'stop') successMsg = 'Siklus penyiraman dihentikan (simulasi)'
      else if (dialog?.kind === 'pipeWater')
        successMsg = `Penyiraman ${dialog.pipeLabel} dimulai (simulasi)`
      else successMsg = `Penyiraman ${dialog?.pipeLabel} dihentikan (simulasi)`
      toast.success(successMsg)
    } else {
      toast.error(`Ditolak aturan keselamatan: ${result.message}`)
    }
  }

  const dialogContent = (() => {
    if (!dialog) return null
    const pipe = dialog.pipeId ? garden.pipes.find((p) => p.id === dialog.pipeId) : null
    if (dialog.kind === 'mode') {
      const toManual = dialog.mode === 'MANUAL'
      return {
        title: `Ubah ke mode ${toManual ? 'MANUAL' : 'AUTO'}?`,
        message: toManual
          ? 'Siklus otomatis akan dihentikan dan semua valve pipa kembali tertutup. Kamu dapat menyiram per pipa secara manual.'
          : 'Penyiraman akan kembali dijalankan otomatis berdasarkan ambang kelembapan tanah (nilai konfigurabel).',
        confirmLabel: toManual ? 'Aktifkan Manual' : 'Aktifkan Otomatis',
        danger: false,
      }
    }
    if (dialog.kind === 'start') {
      return {
        title: 'Jalankan siklus penyiraman?',
        message: `Pipa dengan minimal satu zona kering akan disiram berurutan, satu pipa dalam satu waktu (durasi demo ${THRESHOLDS.pipeWaterSecondsDemo} detik per pipa).`,
        detail: interlock.reasons.garden || 'Aturan keselamatan tetap berlaku selama siklus berjalan.',
        confirmLabel: 'Jalankan siklus',
        danger: false,
      }
    }
    if (dialog.kind === 'stop') {
      return {
        title: 'Hentikan siklus penyiraman?',
        message: 'Pipa yang sedang disiram akan dihentikan dan semua valve kembali tertutup.',
        confirmLabel: 'Hentikan siklus',
        danger: true,
      }
    }
    if (dialog.kind === 'pipeWater') {
      return {
        title: `Siram ${pipe?.label ?? dialog.pipeId} sekarang?`,
        message: `Valve ${pipe?.label} akan terbuka selama ±${THRESHOLDS.pipeWaterSecondsDemo} detik (durasi demo) dan seluruh nozel di pipa ini (${pipe?.zones.join(', ')}) akan menyiram bersamaan, lalu menutup otomatis.`,
        detail: 'Perintah ini hanya simulasi frontend - aturan keselamatan firmware tetap berlaku.',
        confirmLabel: 'Siram sekarang',
        danger: false,
      }
    }
    return {
      title: `Hentikan penyiraman ${pipe?.label ?? dialog.pipeId}?`,
      message: `Valve ${pipe?.label} akan segera ditutup dan nozel berhenti menyiram.`,
      confirmLabel: 'Hentikan',
      danger: true,
    }
  })()

  return (
    <div className="flex flex-col gap-6">
      {rainActive && (
        <InfoBanner tone="warning" title="Sensor hujan aktif">
          Penyiraman taman ditahan selama hujan terdeteksi. Pompa dan valve tidak akan dijalankan.
        </InfoBanner>
      )}
      {garden.toren.levelState === 'LOW' && (
        <InfoBanner tone="danger" title="Toren air bersih rendah">
          Irigasi dan refill diblokir sampai level toren aman kembali.
        </InfoBanner>
      )}
      {!interlock.allowGarden && !rainActive && garden.toren.levelState !== 'LOW' && (
        <InfoBanner tone="danger" title="Irigasi diblokir">
          {interlock.reasons.garden}
        </InfoBanner>
      )}

      <GardenControls
        state={state}
        startBlockedReason={startCheck.allowed ? null : startCheck.reason}
        readOnly={readOnly}
        onModeChange={(m) => setDialog({ kind: 'mode', mode: m })}
        onStartCycle={() => setDialog({ kind: 'start' })}
        onStopCycle={() => setDialog({ kind: 'stop' })}
      />

      <PipeLayout
        pipes={garden.pipes}
        zones={garden.zones}
        pumpOn={garden.pumpGarden.on}
        blocked={garden.pumpGarden.blocked}
        reason={garden.pumpGarden.reason}
        readOnly={readOnly}
        waterCheck={pipeCheck}
        onWater={(pipeId) => {
          const pipe = garden.pipes.find((p) => p.id === pipeId)
          setDialog({ kind: 'pipeWater', pipeId, pipeLabel: pipe?.label })
        }}
        onStop={(pipe) =>
          setDialog(
            mode === 'AUTO' && garden.cycle.running
              ? { kind: 'stop' }
              : { kind: 'pipeStop', pipeId: pipe.id, pipeLabel: pipe.label },
          )
        }
      />

      <CycleProgress cycle={garden.cycle} pipes={garden.pipes} mode={mode} now={now} />

      <section>
        <SectionHeader
          title="Enam Zona pada Dua Pipa"
          subtitle="Sensor kelembapan M1-M4 di A1, A2, B1, B2 - zona A3 & B3 tanpa sensor. Air disalurkan lewat 1 valve per pipa (normally-closed)"
          action={
            <span className="flex items-center gap-1.5 text-xs text-ink-soft">
              <Droplets size={14} className="text-brand-600" />
              Satu pipa dalam satu waktu
            </span>
          }
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {garden.zones.map((zone) => {
            const pipe = garden.pipes.find((p) => p.id === zone.pipeId)
            const watering = pipe?.valveOpen
            return (
              <ZoneCard
                key={zone.id}
                zone={zone}
                pipe={pipe}
                mode={mode}
                progressPct={
                  watering
                    ? Math.min(100, (progressSource / THRESHOLDS.pipeWaterSecondsDemo) * 100)
                    : 0
                }
                remainingSec={
                  watering ? Math.ceil(THRESHOLDS.pipeWaterSecondsDemo - progressSource) : 0
                }
              />
            )
          })}
        </div>
      </section>

      <InfoBanner tone="info" title="Catatan keselamatan">
        <span className="flex items-start gap-2">
          <ShieldAlert size={15} className="mt-0.5 shrink-0" />
          <span>
            Kontrol manual di dashboard tidak mematikan aturan keselamatan firmware: valve selalu
            tertutup secara normal, penyiraman berurutan satu pipa dalam satu waktu, dan sensor yang
            tidak valid tidak pernah dianggap bernilai normal.
            {garden.rain.quality !== 'valid' && ' Sensor hujan saat ini tidak valid.'}
          </span>
        </span>
      </InfoBanner>

      <ConfirmDialog
        open={Boolean(dialog)}
        title={dialogContent?.title || ''}
        message={dialogContent?.message || ''}
        detail={dialogContent?.detail}
        confirmLabel={dialogContent?.confirmLabel}
        danger={dialogContent?.danger}
        busy={busy}
        onConfirm={handleConfirm}
        onCancel={() => !busy && setDialog(null)}
      />
    </div>
  )
}
