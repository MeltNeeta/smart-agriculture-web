import { ArrowDown, Beaker, Droplets, GitBranch, RefreshCw, Waves } from 'lucide-react'
import { Card, CardBody } from '../common/Card'
import { StatusPill } from '../common/StatusPill'
import { InfoBanner } from '../common/InfoBanner'

function FlowNode({ icon: Icon, title, sub, state = 'idle', badge }) {
  const styles = {
    active: 'border-brand-300 bg-brand-50/70 shadow-sm',
    idle: 'border-gray-200 bg-white',
    blocked: 'border-red-200 bg-red-50',
    dimmed: 'border-gray-200 bg-white opacity-60',
  }

  return (
    <div className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${styles[state]}`}>
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
          state === 'blocked'
            ? 'bg-red-100 text-danger'
            : state === 'active'
              ? 'bg-brand-100 text-brand-700'
              : 'bg-gray-100 text-gray-400'
        }`}
      >
        <Icon size={17} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-forest">{title}</p>
        {sub && <p className="truncate text-xs text-ink-soft">{sub}</p>}
      </div>
      {badge}
    </div>
  )
}

function FlowArrow({ active, label }) {
  return (
    <div className="flex items-center justify-center gap-2 py-0.5">
      <div
        className={`relative h-8 w-0.5 overflow-hidden rounded ${
          active ? 'bg-brand-300' : 'bg-gray-200'
        }`}
      >
        {active && (
          <span
            className="flow-v-dot absolute left-1/2 top-0 block h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-brand-600"
            style={{ '--flow-distance': '26px' }}
          />
        )}
      </div>
      <ArrowDown
        size={13}
        className={active ? 'text-brand-600' : 'text-gray-300'}
        aria-hidden="true"
      />
      <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
        {label}
      </span>
    </div>
  )
}

// Diagram visual: Reservoir (tunggal) -> Pompa -> Manifold -> Hydro A & B -> Return -> Reservoir
export function FlowDiagram({ pumpOn, blocked, reason, branches, reservoirLevel, reservoirState }) {
  const flowing = pumpOn && !blocked
  const nodeState = blocked ? 'blocked' : flowing ? 'active' : 'dimmed'

  return (
    <Card className="h-full">
      <CardBody>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-forest">Diagram Aliran Nutrisi</h2>
            <p className="mt-0.5 text-sm text-ink-soft">
              Reservoir bersama -&gt; pompa sirkulasi -&gt; manifold -&gt; Hydro A/B -&gt; return
            </p>
          </div>
          <StatusPill tone={blocked ? 'danger' : flowing ? 'success' : 'neutral'}>
            {blocked ? 'Diblokir' : flowing ? 'Mengalir' : 'Berhenti'}
          </StatusPill>
        </div>

        {blocked && reason && (
          <InfoBanner tone="danger" title="Aliran dihentikan aturan keselamatan" className="mb-3">
            {reason}
          </InfoBanner>
        )}

        <div className="mx-auto flex max-w-2xl flex-col items-stretch">
          <FlowNode
            icon={Droplets}
            title="Reservoir Nutrisi"
            sub={`${reservoirLevel}% tersedia · status ${reservoirState}`}
            state={blocked ? 'blocked' : 'active'}
            badge={<StatusPill tone="neutral">60 L</StatusPill>}
          />

          <FlowArrow active={flowing} label="suplai ke pompa" />

          <FlowNode
            icon={RefreshCw}
            title="Pompa Sirkulasi"
            sub={blocked ? 'Dinonaktifkan interlock' : pumpOn ? 'Menyala - mengalirkan larutan' : 'Berhenti'}
            state={nodeState}
            badge={
              <StatusPill tone={blocked ? 'danger' : pumpOn ? 'success' : 'neutral'}>
                {blocked ? 'BLOCKED' : pumpOn ? 'ON' : 'OFF'}
              </StatusPill>
            }
          />

          <FlowArrow active={flowing} label="menuju manifold" />

          <FlowNode
            icon={GitBranch}
            title="Manifold Distribusi"
            sub="Membagi aliran ke dua jalur hidroponik"
            state={nodeState}
          />

          <FlowArrow active={flowing} label="distribusi cabang" />

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col">
              <FlowNode
                icon={Waves}
                title="Hydro A"
                sub={flowing ? `Debit ${branches.A.flowLpm} L/mnt` : 'Tidak ada aliran'}
                state={nodeState}
                badge={
                  <StatusPill tone={branches.A.active && flowing ? 'success' : 'neutral'}>
                    {branches.A.active && flowing ? 'Aktif' : 'Berhenti'}
                  </StatusPill>
                }
              />
              <FlowArrow active={flowing} label="return A" />
            </div>
            <div className="flex flex-col">
              <FlowNode
                icon={Waves}
                title="Hydro B"
                sub={flowing ? `Debit ${branches.B.flowLpm} L/mnt` : 'Tidak ada aliran'}
                state={nodeState}
                badge={
                  <StatusPill tone={branches.B.active && flowing ? 'success' : 'neutral'}>
                    {branches.B.active && flowing ? 'Aktif' : 'Berhenti'}
                  </StatusPill>
                }
              />
              <FlowArrow active={flowing} label="return B" />
            </div>
          </div>

          <FlowNode
            icon={Beaker}
            title="Kolektor Return"
            sub="Menampung aliran kembali dari Hydro A & Hydro B"
            state={nodeState}
          />

          <FlowArrow active={flowing} label="kembali ke reservoir" />

          <FlowNode
            icon={Droplets}
            title="Reservoir Nutrisi (sumber yang sama)"
            sub="Larutan dikumpulkan ulang - tidak ada reservoir terpisah"
            state={blocked ? 'blocked' : 'active'}
            badge={<StatusPill tone="info">Sirkular</StatusPill>}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-4 border-t border-gray-100 pt-3 text-[11px] text-ink-soft">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-brand-400" /> Aliran aktif
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-gray-200" /> Berhenti
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-red-300" /> Diblokir interlock
          </span>
        </div>
      </CardBody>
    </Card>
  )
}
