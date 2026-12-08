import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardBody } from '../common/Card'
import { StatusPill } from '../common/StatusPill'
import { formatAxisDate, formatAxisTime, formatDateTime } from '../../utils/format'

function axisFormatter(range) {
  return (ts) => (range === '7d' ? formatAxisDate(ts) : formatAxisTime(ts))
}

export function SensorChart({
  title,
  unit,
  data,
  lines,
  type = 'line',
  range,
  latest,
  quality = 'valid',
  refLines = [],
  height = 220,
  span = '',
  note,
}) {
  const fmtAxis = axisFormatter(range)
  const isMulti = lines.length > 1
  const stroke = lines[0]?.color || '#16a34a'

  const tooltipStyle = {
    backgroundColor: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    fontSize: '12px',
    boxShadow: '0 4px 10px rgba(0,0,0,0.06)',
  }

  const renderChart = () => {
    const common = (
      <>
        <CartesianGrid stroke="#eef2f1" strokeDasharray="3 3" />
        <XAxis
          dataKey="t"
          type="number"
          domain={['dataMin', 'dataMax']}
          tickFormatter={fmtAxis}
          tick={{ fontSize: 10, fill: '#6b7280' }}
          tickLine={false}
          axisLine={{ stroke: '#e5e7eb' }}
          minTickGap={40}
        />
        <YAxis
          tick={{ fontSize: 10, fill: '#6b7280' }}
          tickLine={false}
          axisLine={false}
          width={44}
          domain={['auto', 'auto']}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          labelFormatter={(ts) => formatDateTime(ts)}
          formatter={(value, name) => [`${value} ${unit}`.trim(), name]}
        />
      </>
    )

    if (type === 'area') {
      return (
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          {common}
          {refLines.map((r) => (
            <ReferenceLine key={r.label} y={r.value} stroke={r.color} strokeDasharray="4 4" />
          ))}
          <Area
            type="monotone"
            dataKey={lines[0].key}
            name={lines[0].name}
            stroke={stroke}
            strokeWidth={2}
            fill={stroke}
            fillOpacity={0.12}
            dot={false}
            activeDot={{ r: 3 }}
            isAnimationActive={false}
          />
        </AreaChart>
      )
    }

    return (
      <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        {common}
        {refLines.map((r) => (
          <ReferenceLine key={r.label} y={r.value} stroke={r.color} strokeDasharray="4 4" />
        ))}
        {lines.map((l) => (
          <Line
            key={l.key}
            type="monotone"
            dataKey={l.key}
            name={l.name}
            stroke={l.color}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 3 }}
            connectNulls
            isAnimationActive={false}
          />
        ))}
        {isMulti && (
          <Legend
            iconType="circle"
            iconSize={7}
            wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }}
          />
        )}
      </LineChart>
    )
  }

  const qualityTone =
    quality === 'valid' ? 'success' : quality === 'stale' ? 'warning' : 'danger'
  const qualityLabel =
    quality === 'valid' ? 'Valid' : quality === 'stale' ? 'Stale' : 'Error'

  return (
    <Card className={`h-full ${span}`}>
      <CardBody>
        <div className="mb-2 flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-forest">{title}</h3>
            <p className="text-[11px] text-ink-soft">
              {note || `Satuan: ${unit}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {latest !== null && latest !== undefined && (
              <span className="text-sm font-bold text-forest">
                {latest}
                <span className="ml-0.5 text-[11px] font-semibold text-ink-soft">{unit}</span>
              </span>
            )}
            {(latest === null || latest === undefined) && (
              <span className="text-sm font-bold text-danger">N/A</span>
            )}
            <StatusPill tone={qualityTone}>{qualityLabel}</StatusPill>
          </div>
        </div>

        <div style={{ height }} className="w-full">
          <ResponsiveContainer width="100%" height="100%">
            {renderChart()}
          </ResponsiveContainer>
        </div>
      </CardBody>
    </Card>
  )
}
