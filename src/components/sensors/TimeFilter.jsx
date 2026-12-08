import { TIME_RANGES } from '../../utils/sensorHistory'

export function TimeFilter({ value, onChange }) {
  return (
    <div className="inline-flex flex-wrap rounded-lg bg-gray-100 p-1" role="group" aria-label="Filter waktu grafik">
      {TIME_RANGES.map((r) => (
        <button
          key={r.key}
          type="button"
          onClick={() => onChange(r.key)}
          className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
            value === r.key ? 'bg-white text-forest shadow-sm' : 'text-ink-soft hover:text-forest'
          }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  )
}
