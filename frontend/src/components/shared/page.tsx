import { ChevronRight, Info } from 'lucide-react'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Card, CardHeader, Tooltip } from '@/components/ui/primitives'
import { cn } from '@/lib/utils'

export function PageHeader({
  title,
  description,
  crumbs,
  actions,
  meta,
}: {
  title: string
  description?: string
  crumbs?: { label: string; href: string }[]
  actions?: ReactNode
  meta?: ReactNode
}) {
  return (
    <header className="flex flex-col gap-1">
      {crumbs && (
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-1 text-sm text-ink-soft">
            {crumbs.map((c) => (
              <li key={c.href} className="flex items-center gap-1">
                <Link to={c.href} className="rounded-chip hover:text-ink hover:underline">
                  {c.label}
                </Link>
                <ChevronRight className="size-3" aria-hidden />
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-ink">{title}</h1>
            {meta}
          </div>
          {description && <p className="text-base text-ink-soft">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  )
}

/** Comparison text says better/worse in words, so the meaning is not carried by color alone. */
export function KpiCard({
  label,
  value,
  sub,
  formula,
  delta,
  deltaFormat,
  invertDelta,
}: {
  label: string
  value: string
  sub?: string
  formula: string
  delta?: number
  deltaFormat?: (absolute: number) => string
  invertDelta?: boolean
}) {
  const good = delta !== undefined && (invertDelta ? delta < 0 : delta > 0)
  const flat = delta === 0
  const Icon = flat ? Minus : delta !== undefined && delta > 0 ? ArrowUpRight : ArrowDownRight
  return (
    <Card className="flex min-h-28 flex-col gap-1 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-ink-soft">{label}</p>
        <Tooltip content={formula}>
          <button
            aria-label={`How ${label} is calculated: ${formula}`}
            className="rounded-chip text-ink-soft hover:text-ink"
          >
            <Info className="size-4" aria-hidden />
          </button>
        </Tooltip>
      </div>
      <p className="tnum text-xl font-semibold tracking-tight text-ink">{value}</p>
      <div className="mt-auto flex flex-wrap items-center gap-x-2 text-xs text-ink-soft">
        {delta !== undefined && (
          <span
            className={cn(
              'tnum inline-flex items-center gap-0.5 font-medium',
              flat ? 'text-ink-soft' : good ? 'text-success-ink' : 'text-danger-ink',
            )}
          >
            <Icon className="size-3" aria-hidden />
            {deltaFormat ? deltaFormat(Math.abs(delta)) : Math.abs(delta)}
            <span className="sr-only">{delta > 0 ? 'more' : 'less'} than previous period</span>
          </span>
        )}
        {sub && <span>{sub}</span>}
      </div>
    </Card>
  )
}

export function ChartCard({
  title,
  description,
  action,
  summary,
  className,
  children,
}: {
  title: string
  description?: string
  action?: ReactNode
  /** Text version of the chart's takeaway, for screen readers and at-a-glance reading. */
  summary?: string
  className?: string
  children: ReactNode
}) {
  return (
    <Card className={cn('flex min-w-0 flex-col', className)}>
      <CardHeader title={title} description={description} action={action} />
      <div className="min-w-0 flex-1 p-4 pt-2">{children}</div>
      {summary && <p className="border-t border-line px-6 py-2 text-sm text-ink-soft">{summary}</p>}
    </Card>
  )
}

export function DetailList({
  items,
}: {
  items: { label: string; value: ReactNode; wide?: boolean }[]
}) {
  return (
    <dl className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className={cn('min-w-0', item.wide && 'sm:col-span-2')}>
          <dt className="text-sm text-ink-soft">{item.label}</dt>
          <dd className="break-words text-base text-ink">{item.value || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}
