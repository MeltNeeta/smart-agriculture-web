import { useState } from 'react'
import { Beaker, CheckCircle2, Droplets, Gauge, RefreshCw, Waves } from 'lucide-react'
import { SectionHeader } from '../components/common/SectionHeader'
import { Card, CardBody } from '../components/common/Card'
import { MetricCard } from '../components/common/MetricCard'
import { LevelBar } from '../components/common/LevelBar'
import { StatusPill } from '../components/common/StatusPill'
import { InfoBanner } from '../components/common/InfoBanner'
import { Button } from '../components/common/Button'
import { Toggle } from '../components/common/Toggle'
import { ConfirmDialog } from '../components/common/ConfirmDialog'
import { FlowDiagram } from '../components/hydroponic/FlowDiagram'
import { BranchCard } from '../components/hydroponic/BranchCard'
import { useSystem } from '../hooks/systemContext'
import { useAuth } from '../hooks/authContext'
import { useToast } from '../hooks/useToast'
import { THRESHOLDS } from '../data/mockData'
import { phStatus, tdsStatus } from '../utils/safetyRules'

export function HydroponicPage() {
  const { state, dispatch } = useSystem()
  const { hasControl } = useAuth()
  const toast = useToast()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const readOnly = !hasControl

  const hydro = state.hydro
  const ph = phStatus(hydro.ph.value, hydro.ph.quality)
  const tds = tdsStatus(hydro.tds.value, hydro.tds.quality)

  const systemState =
    hydro.reservoir.levelState === 'LOW'
      ? { tone: 'danger', label: 'Terbatas', desc: 'Reservoir di bawah minimum - pompa sirkulasi diblokir' }
      : ph.key === 'warning' || tds.key === 'warning'
        ? { tone: 'warning', label: 'Perlu Perhatian', desc: 'pH atau TDS di luar rentang konfigurabel' }
        : { tone: 'success', label: 'Normal', desc: 'Parameter dalam rentang dan sirkulasi berjalan' }

  const reservoirVolume = ((hydro.reservoir.levelPct / 100) * hydro.reservoir.capacityL).toFixed(1)

  const handleTogglePump = async () => {
    if (readOnly) return
    setBusy(true)
    const result = await dispatch({
      type: 'pumpCirc',
      action: hydro.pumpCirc.on ? 'off' : 'on',
    })
    setBusy(false)
    setConfirmOpen(false)
    if (result.ok) toast.success(`Perintah pompa sirkulasi diterima (simulasi): ${result.message}`)
    else toast.error(`Ditolak aturan keselamatan: ${result.message}`)
  }

  return (
    <div className="flex flex-col gap-6">
      <InfoBanner tone="info" title="Satu reservoir nutrisi bersama">
        Hydro A dan Hydro B memakai <strong>satu reservoir 60 liter</strong> dan satu pompa
        sirkulasi yang sama. Air bersih (toren) dipisahkan sepenuhnya dari larutan nutrisi.
        Dosis nutrisi otomatis belum diaktifkan pada tahap ini.
      </InfoBanner>

      <section>
        <SectionHeader
          title="Parameter Larutan Nutrisi"
          subtitle="Data simulasi (DEMO) - sensor pH, TDS, dan suhu air pada jalur bersama"
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            icon={Beaker}
            label="pH"
            value={hydro.ph.value === null ? null : hydro.ph.value.toFixed(1)}
            unit="pH"
            tone={ph.key === 'normal' ? 'success' : ph.key === 'warning' ? 'warning' : 'danger'}
            footer={ph.label}
            hint={`Target ${THRESHOLDS.phTarget} · rentang ${THRESHOLDS.phOkMin}-${THRESHOLDS.phOkMax}`}
          />
          <MetricCard
            icon={Gauge}
            label="TDS"
            value={hydro.tds.value}
            unit="ppm"
            tone={tds.key === 'normal' ? 'success' : tds.key === 'warning' ? 'warning' : 'danger'}
            footer={tds.label}
            hint={`Target ${THRESHOLDS.tdsTarget} · rentang ${THRESHOLDS.tdsOkMin}-${THRESHOLDS.tdsOkMax}`}
          />
          <MetricCard
            icon={Waves}
            label="Suhu Air"
            value={hydro.waterTemp.value}
            unit="°C"
            tone={hydro.waterTemp.quality === 'valid' ? 'success' : 'danger'}
            footer={hydro.waterTemp.quality === 'valid' ? 'Valid' : 'Error'}
            hint={`Rentang konfigurabel ${THRESHOLDS.waterTempMin}-${THRESHOLDS.waterTempMax} °C`}
          />
          <Card>
            <CardBody className="flex h-full flex-col">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 text-ink-soft">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <CheckCircle2 size={16} />
                  </span>
                  <span className="text-sm font-medium">Status Sistem Hidroponik</span>
                </div>
                <StatusPill tone={systemState.tone}>{systemState.label}</StatusPill>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">{systemState.desc}</p>
              <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
                <StatusPill tone={hydro.pumpCirc.on ? 'success' : 'neutral'} dot={false}>
                  Sirkulasi {hydro.pumpCirc.on ? 'ON' : 'OFF'}
                </StatusPill>
                <StatusPill
                  tone={
                    hydro.reservoir.levelState === 'LOW'
                      ? 'danger'
                      : hydro.reservoir.levelState === 'HIGH'
                        ? 'warning'
                        : 'success'
                  }
                  dot={false}
                >
                  Reservoir {hydro.reservoir.levelState}
                </StatusPill>
                <StatusPill
                  tone={hydro.pumpRefill.on ? 'success' : 'neutral'}
                  dot={false}
                >
                  Refill {hydro.pumpRefill.on ? 'ON' : 'OFF'}
                </StatusPill>
              </div>
            </CardBody>
          </Card>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <FlowDiagram
            pumpOn={hydro.pumpCirc.on}
            blocked={hydro.pumpCirc.blocked}
            reason={hydro.pumpCirc.reason}
            branches={hydro.branches}
            reservoirLevel={hydro.reservoir.levelPct}
            reservoirState={hydro.reservoir.levelState}
          />
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardBody>
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-forest">Reservoir & Pompa</h2>
                  <p className="mt-0.5 text-sm text-ink-soft">Kendali sirkulasi (simulasi)</p>
                </div>
                <Droplets size={18} className="text-brand-600" />
              </div>

              <LevelBar
                title="Level Reservoir Nutrisi"
                percent={hydro.reservoir.levelPct}
                levelState={hydro.reservoir.levelState}
                capacityText={`${reservoirVolume} / ${hydro.reservoir.capacityL} L`}
                detail={
                  hydro.reservoir.levelState === 'LOW'
                    ? 'Di bawah minimum: pompa sirkulasi diblokir'
                    : 'Cukup untuk sirkulasi ke Hydro A & B'
                }
              />

              <div className="mt-4 rounded-lg bg-surface p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-forest">Pompa Sirkulasi</p>
                    <p className="text-[11px] text-ink-soft">Aturan interlock tetap berlaku</p>
                  </div>
                  <Toggle
                    checked={hydro.pumpCirc.on}
                    onChange={() => !readOnly && setConfirmOpen(true)}
                    disabled={busy || readOnly}
                    labelOn="ON"
                    labelOff="OFF"
                  />
                </div>
                {readOnly && (
                  <p className="mt-2 text-[11px] font-medium text-ink-soft">
                    Mode lihat saja - hanya Admin yang boleh mengubah pompa
                  </p>
                )}
                {hydro.pumpCirc.blocked && hydro.pumpCirc.reason && (
                  <p className="mt-2 text-xs font-medium leading-relaxed text-danger">
                    {hydro.pumpCirc.reason}
                  </p>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  icon={RefreshCw}
                  className="mt-3 w-full"
                  onClick={() => setConfirmOpen(true)}
                  disabled={readOnly}
                  title={readOnly ? 'Hanya Admin yang boleh mengubah kontrol' : undefined}
                >
                  {hydro.pumpCirc.on ? 'Matikan pompa sirkulasi' : 'Nyalakan pompa sirkulasi'}
                </Button>
              </div>

              <div className="mt-3 flex items-center justify-between rounded-lg bg-surface px-3 py-2.5">
                <span className="text-xs text-ink-soft">Pompa Refill Reservoir</span>
                <StatusPill
                  tone={
                    hydro.pumpRefill.blocked
                      ? 'danger'
                      : hydro.pumpRefill.on
                        ? 'success'
                        : 'neutral'
                  }
                >
                  {hydro.pumpRefill.blocked ? 'Diblokir' : hydro.pumpRefill.on ? 'ON' : 'OFF'}
                </StatusPill>
              </div>
              {hydro.pumpRefill.blocked && hydro.pumpRefill.reason && (
                <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                  {hydro.pumpRefill.reason}
                </p>
              )}
            </CardBody>
          </Card>

          <BranchCard
            branch={hydro.branches.A}
            name="Hydro A"
            active={hydro.branches.A.active}
            shared="Jalur suplai & return dari reservoir bersama"
          />
          <BranchCard
            branch={hydro.branches.B}
            name="Hydro B"
            active={hydro.branches.B.active}
            shared="Jalur suplai & return dari reservoir bersama"
          />
        </div>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title={hydro.pumpCirc.on ? 'Matikan pompa sirkulasi?' : 'Nyalakan pompa sirkulasi?'}
        message={
          hydro.pumpCirc.on
            ? 'Larutan nutrisi tidak akan diedarkan ke Hydro A dan Hydro B selama pompa mati.'
            : 'Pompa akan mengalirkan larutan nutrisi dari reservoir bersama ke Hydro A dan Hydro B.'
        }
        detail={
          hydro.pumpCirc.blocked && hydro.pumpCirc.reason
            ? `Saat ini diblokir: ${hydro.pumpCirc.reason}`
            : 'Perintah ini hanya simulasi frontend, bukan kontrol hardware sungguhan.'
        }
        confirmLabel={hydro.pumpCirc.on ? 'Matikan' : 'Nyalakan'}
        danger={hydro.pumpCirc.on}
        busy={busy}
        onConfirm={handleTogglePump}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}
