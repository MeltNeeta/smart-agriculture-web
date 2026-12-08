import { Cpu, MonitorSmartphone, Radio, ShieldCheck } from 'lucide-react'
import { Card, CardBody } from '../common/Card'
import { StatusPill } from '../common/StatusPill'
import { DemoBadge } from '../common/DemoBadge'
import { useSystem } from '../../hooks/systemContext'
import { formatRelative } from '../../utils/format'

function InfoItem({ icon: Icon, label, value, pill }) {
  return (
    <div className="flex items-start gap-3 rounded-lg bg-surface px-3 py-2.5">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-brand-600 shadow-sm">
        <Icon size={14} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide text-ink-soft">{label}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-semibold text-forest">{value}</p>
          {pill}
        </div>
      </div>
    </div>
  )
}

export function StatusBanner() {
  const { state } = useSystem()
  const { system } = state

  return (
    <Card>
      <CardBody className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <Radio size={20} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-forest">Status Sistem</h2>
              <StatusPill tone="warning">Mode DEMO</StatusPill>
              <DemoBadge />
            </div>
            <p className="mt-1 text-sm text-ink-soft">
              Dashboard berjalan dengan data simulasi. Belum ada koneksi ke perangkat sungguhan.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusPill tone="neutral">ESP32-S3: {system.esp32.label}</StatusPill>
              <span className="text-xs text-ink-soft">
                Diperbarui {formatRelative(system.lastUpdate)}
              </span>
            </div>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 xl:w-[560px]">
          <InfoItem
            icon={ShieldCheck}
            label="Mode Kontrol Taman"
            value={system.gardenMode === 'AUTO' ? 'Otomatis' : 'Manual'}
            pill={
              <StatusPill tone={system.gardenMode === 'AUTO' ? 'success' : 'info'}>
                {system.gardenMode}
              </StatusPill>
            }
          />
          <InfoItem
            icon={Cpu}
            label="Target Perangkat"
            value={system.esp32.target}
            pill={<StatusPill tone="neutral">Belum terhubung</StatusPill>}
          />
          <InfoItem
            icon={MonitorSmartphone}
            label="Firmware"
            value={system.esp32.firmware}
            pill={<StatusPill tone="warning">Simulasi</StatusPill>}
          />
          <InfoItem
            icon={Radio}
            label="Sumber Data"
            value="Mock / Simulasi frontend"
            pill={<DemoBadge />}
          />
        </div>
      </CardBody>
    </Card>
  )
}
