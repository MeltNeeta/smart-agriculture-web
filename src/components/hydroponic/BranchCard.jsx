import { ArrowDownLeft, ArrowUpRight, Waves } from 'lucide-react'
import { Card, CardBody } from '../common/Card'
import { StatusPill } from '../common/StatusPill'

export function BranchCard({ branch, name, active, shared }) {
  return (
    <Card className="h-full">
      <CardBody>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <Waves size={16} />
            </span>
            <div>
              <h3 className="text-sm font-bold text-forest">{name}</h3>
              <p className="text-[11px] text-ink-soft">{shared}</p>
            </div>
          </div>
          <StatusPill tone={active ? 'success' : 'neutral'}>{active ? 'Mengalir' : 'Berhenti'}</StatusPill>
        </div>

        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between rounded-lg bg-surface px-3 py-2">
            <span className="flex items-center gap-1.5 text-xs text-ink-soft">
              <ArrowUpRight size={13} className="text-brand-600" />
              Jalur suplai
            </span>
            <span className="text-xs font-semibold text-forest">{active ? 'Terbuka' : 'Tertutup'}</span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-surface px-3 py-2">
            <span className="flex items-center gap-1.5 text-xs text-ink-soft">
              <ArrowDownLeft size={13} className="text-sky-600" />
              Jalur return
            </span>
            <span className="text-xs font-semibold text-forest">{active ? 'Aktif' : 'Tidak aktif'}</span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-surface px-3 py-2">
            <span className="text-xs text-ink-soft">Debit terukur</span>
            <span className="text-xs font-semibold text-forest">
              {active ? `${branch.flowLpm} L/mnt` : '0 L/mnt'}
            </span>
          </div>
        </div>
      </CardBody>
    </Card>
  )
}
