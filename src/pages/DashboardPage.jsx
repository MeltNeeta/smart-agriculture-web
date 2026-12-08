import {
  Beaker,
  Droplets,
  Gauge,
  RefreshCw,
  Sprout,
  Thermometer,
  Waves,
} from 'lucide-react'
import { SectionHeader } from '../components/common/SectionHeader'
import { Card, CardBody } from '../components/common/Card'
import { MetricCard } from '../components/common/MetricCard'
import { LevelBar } from '../components/common/LevelBar'
import { StatusPill } from '../components/common/StatusPill'
import { StatusBanner } from '../components/dashboard/StatusBanner'
import { PumpStatusCard } from '../components/dashboard/PumpStatusCard'
import { GardenSummary } from '../components/dashboard/GardenSummary'
import { AlertsPanel } from '../components/dashboard/AlertsPanel'
import { ActivityFeed } from '../components/dashboard/ActivityFeed'
import { useSystem } from '../hooks/systemContext'
import { THRESHOLDS } from '../data/mockData'
import { phStatus, tdsStatus } from '../utils/safetyRules'

const qualityTone = (q) => (q === 'valid' ? 'success' : q === 'stale' ? 'warning' : 'danger')
const qualityLabel = (q) => (q === 'valid' ? 'Valid' : q === 'stale' ? 'Stale' : 'Error')

export function DashboardPage() {
  const { state } = useSystem()
  const { environment: env, hydro, garden, alerts, activity } = state

  const ph = phStatus(hydro.ph.value, hydro.ph.quality)
  const tds = tdsStatus(hydro.tds.value, hydro.tds.quality)
  const reservoirVolume = ((hydro.reservoir.levelPct / 100) * hydro.reservoir.capacityL).toFixed(1)

  return (
    <div className="flex flex-col gap-6">
      <StatusBanner />

      <section>
        <SectionHeader
          title="Sensor Utama"
          subtitle="Data simulasi (DEMO) yang diperbarui secara berkala - bukan hasil pengukuran aktual"
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <MetricCard
            icon={Thermometer}
            label="Suhu Udara"
            value={env.airTemp.value}
            unit="°C"
            tone={qualityTone(env.airTemp.quality)}
            footer={qualityLabel(env.airTemp.quality)}
            hint={`Rentang konfigurabel ${THRESHOLDS.airTempMin}-${THRESHOLDS.airTempMax} °C`}
          />
          <MetricCard
            icon={Droplets}
            label="Kelembapan Udara"
            value={env.airHumidity.value}
            unit="%"
            tone={qualityTone(env.airHumidity.quality)}
            footer={qualityLabel(env.airHumidity.quality)}
            hint={`Rentang konfigurabel ${THRESHOLDS.airHumMin}-${THRESHOLDS.airHumMax} %`}
          />
          <MetricCard
            icon={Waves}
            label="Suhu Air"
            value={hydro.waterTemp.value}
            unit="°C"
            tone={qualityTone(hydro.waterTemp.quality)}
            footer={qualityLabel(hydro.waterTemp.quality)}
            hint="Larutan nutrisi reservoir bersama"
          />
          <MetricCard
            icon={Beaker}
            label="pH Hidroponik"
            value={hydro.ph.value === null ? null : hydro.ph.value.toFixed(1)}
            unit="pH"
            tone={ph.key === 'normal' ? 'success' : ph.key === 'warning' ? 'warning' : 'danger'}
            footer={ph.label}
            hint={`Target ${THRESHOLDS.phTarget} · rentang ${THRESHOLDS.phOkMin}-${THRESHOLDS.phOkMax}`}
          />
          <MetricCard
            icon={Gauge}
            label="TDS Hidroponik"
            value={hydro.tds.value}
            unit="ppm"
            tone={tds.key === 'normal' ? 'success' : tds.key === 'warning' ? 'warning' : 'danger'}
            footer={tds.label}
            hint={`Target ${THRESHOLDS.tdsTarget} · rentang ${THRESHOLDS.tdsOkMin}-${THRESHOLDS.tdsOkMax}`}
          />
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <CardBody className="flex h-full flex-col justify-between gap-5">
            <div>
              <h2 className="text-base font-semibold text-forest">Level Air</h2>
              <p className="mt-0.5 text-sm text-ink-soft">Dua wadah terpisah satu sama lain</p>
            </div>
            <LevelBar
              title="Reservoir Nutrisi"
              percent={hydro.reservoir.levelPct}
              levelState={hydro.reservoir.levelState}
              capacityText={`${reservoirVolume} / ${hydro.reservoir.capacityL} L`}
              detail="Bersama untuk Hydro A & Hydro B"
            />
            <LevelBar
              title="Toren Air Bersih"
              percent={garden.toren.levelPct}
              levelState={garden.toren.levelState}
              detail="Terpisah dari larutan nutrisi"
            />
          </CardBody>
        </Card>

        <Card className="xl:col-span-2">
          <CardBody>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-forest">Status Pompa</h2>
                <p className="mt-0.5 text-sm text-ink-soft">
                  Status aktuator hasil simulasi dengan aturan interlock
                </p>
              </div>
              <StatusPill tone={hydro.pumpCirc.on ? 'success' : 'neutral'}>
                Sirkulasi {hydro.pumpCirc.on ? 'ON' : 'OFF'}
              </StatusPill>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <PumpStatusCard
                icon={RefreshCw}
                name="Pompa Sirkulasi"
                on={hydro.pumpCirc.on}
                blocked={hydro.pumpCirc.blocked}
                reason={hydro.pumpCirc.reason}
                sub="Mengalirkan larutan nutrisi ke Hydro A & B"
              />
              <PumpStatusCard
                icon={Droplets}
                name="Pompa Refill"
                on={hydro.pumpRefill.on}
                blocked={hydro.pumpRefill.blocked}
                reason={hydro.pumpRefill.reason}
                sub="Mengisi reservoir dari toren air bersih"
              />
              <PumpStatusCard
                icon={Sprout}
                name="Pompa Taman"
                on={garden.pumpGarden.on}
                blocked={garden.pumpGarden.blocked}
                reason={garden.pumpGarden.reason}
                sub="Menyuplai air ke pipa irigasi aktif"
              />
            </div>
          </CardBody>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <GardenSummary state={state} />
        </div>
        <AlertsPanel alerts={alerts} />
      </section>

      <ActivityFeed activities={activity.slice(0, 8)} />
    </div>
  )
}
