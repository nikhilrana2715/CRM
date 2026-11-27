import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  LabelList,
} from 'recharts'

/** Fixed order. A series keeps its color through filtering; never reassign by rank. */
export const CHART_COLORS = [
  'var(--color-chart-1)',
  'var(--color-chart-2)',
  'var(--color-chart-3)',
  'var(--color-chart-4)',
]

export interface Series {
  key: string
  label: string
  color?: string
}

type Row = Record<string, string | number>

const axis = { fontSize: 12, fill: 'var(--color-ink-soft)' }

function Legend({ series }: { series: Series[] }) {
  return (
    <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
      {series.map((s, i) => (
        <li key={s.key} className="flex items-center gap-1">
          <span
            aria-hidden
            className="size-2 rounded-full"
            style={{ background: s.color ?? CHART_COLORS[i] }}
          />
          {s.label}
        </li>
      ))}
    </ul>
  )
}

interface TooltipEntry {
  dataKey?: unknown
  value?: unknown
  color?: string
}

function ChartTooltip({
  active,
  payload,
  label,
  series,
  format,
}: {
  active?: boolean
  payload?: readonly TooltipEntry[]
  label?: unknown
  series: Series[]
  format: (v: number) => string
}) {
  if (!active || !payload?.length) return null
  const seen = new Set<string>()
  return (
    <div className="rounded-control border border-line bg-surface px-3 py-2 text-sm shadow-float">
      <p className="mb-1 font-medium text-ink">{String(label)}</p>
      {payload.map((p) => {
        const key = String(p.dataKey)
        if (seen.has(key)) return null
        seen.add(key)
        const index = series.findIndex((s) => s.key === key)
        const s = series[index]
        return (
          <p key={key} className="tnum flex items-center justify-between gap-4 text-ink-soft">
            <span className="flex items-center gap-1">
              <span
                aria-hidden
                className="size-2 rounded-full"
                style={{ background: s?.color ?? CHART_COLORS[index] }}
              />
              {s?.label ?? key}
            </span>
            <span className="font-medium text-ink">{format(Number(p.value))}</span>
          </p>
        )
      })}
    </div>
  )
}

/** Trend over time on one axis. The first series gets a 10% area wash. */
export function TrendChart({
  data,
  x,
  series,
  format,
  height = 256,
  label,
}: {
  data: Row[]
  x: string
  series: Series[]
  format: (v: number) => string
  height?: number
  label: string
}) {
  return (
    <div role="img" aria-label={label}>
      {series.length > 1 && <Legend series={series} />}
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--color-line)" vertical={false} />
          <XAxis
            dataKey={x}
            tick={axis}
            tickLine={false}
            axisLine={{ stroke: 'var(--color-line)' }}
          />
          <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={format} width={56} />
          <Tooltip
            cursor={{ stroke: 'var(--color-line-strong)' }}
            content={(props) => (
              <ChartTooltip {...(props as object)} series={series} format={format} />
            )}
          />
          {series[0] && (
            <Area
              dataKey={series[0].key}
              fill={series[0].color ?? CHART_COLORS[0]}
              fillOpacity={0.1}
              stroke="none"
              isAnimationActive={false}
              activeDot={false}
              legendType="none"
              tooltipType="none"
            />
          )}
          {series.map((s, i) => (
            <Line
              key={s.key}
              dataKey={s.key}
              stroke={s.color ?? CHART_COLORS[i]}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 5, stroke: 'var(--color-surface)', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Bars rank categories. Horizontal suits long labels; one series carries a value at the tip. */
export function BarsChart({
  data,
  category,
  series,
  format,
  layout = 'vertical',
  height = 256,
  label,
  categoryWidth = 136,
}: {
  data: Row[]
  category: string
  series: Series[]
  format: (v: number) => string
  /** "horizontal" = columns, "vertical" = horizontal bars (Recharts naming is by axis). */
  layout?: 'horizontal' | 'vertical'
  height?: number
  label: string
  categoryWidth?: number
}) {
  const bars = layout === 'vertical'
  const single = series.length === 1
  return (
    <div role="img" aria-label={label}>
      {!single && <Legend series={series} />}
      <ResponsiveContainer width="100%" height={height}>
        <BarChart
          data={data}
          layout={layout}
          barGap={2}
          margin={{
            top: single && !bars ? 20 : 8,
            right: single && bars ? 56 : 8,
            left: 0,
            bottom: 0,
          }}
        >
          <CartesianGrid stroke="var(--color-line)" horizontal={!bars} vertical={bars} />
          {bars ? (
            <>
              <XAxis
                type="number"
                tick={axis}
                tickLine={false}
                axisLine={false}
                tickFormatter={format}
              />
              <YAxis
                type="category"
                dataKey={category}
                tick={axis}
                tickLine={false}
                axisLine={{ stroke: 'var(--color-line)' }}
                width={categoryWidth}
              />
            </>
          ) : (
            <>
              <XAxis
                dataKey={category}
                tick={axis}
                tickLine={false}
                axisLine={{ stroke: 'var(--color-line)' }}
              />
              <YAxis
                tick={axis}
                tickLine={false}
                axisLine={false}
                tickFormatter={format}
                width={56}
              />
            </>
          )}
          <Tooltip
            cursor={{ fill: 'var(--color-surface-muted)' }}
            content={(props) => (
              <ChartTooltip {...(props as object)} series={series} format={format} />
            )}
          />
          {series.map((s, i) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              fill={s.color ?? CHART_COLORS[i]}
              maxBarSize={24}
              radius={bars ? [0, 4, 4, 0] : [4, 4, 0, 0]}
              isAnimationActive={false}
            >
              {single && (
                <LabelList
                  dataKey={s.key}
                  position={bars ? 'right' : 'top'}
                  formatter={(v: unknown) => format(Number(v))}
                  style={{ fontSize: 12, fill: 'var(--color-ink-soft)' }}
                />
              )}
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Progress against a target. Text states the number; the bar only supports it. */
export function ProgressBar({ value, label }: { value: number; label: string }) {
  const width = Math.min(100, Math.max(0, value))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2 w-full rounded-full bg-surface-muted"
    >
      <div className="h-2 rounded-full bg-chart-1" style={{ width: `${width}%` }} />
    </div>
  )
}
