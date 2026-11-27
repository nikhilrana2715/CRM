import { useQuery } from '@tanstack/react-query'
import { CalendarCheck, Clock } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ACTIVITY_ICONS } from '@/components/shared/activity'
import { AnalyticsFilterBar, useAnalyticsFilters } from '@/components/shared/analytics-filters'
import { BarsChart, ProgressBar, TrendChart } from '@/components/shared/charts'
import { ChartCard, KpiCard, PageHeader } from '@/components/shared/page'
import { EmptyState, ErrorState, PageSkeleton, UserName } from '@/components/shared/states'
import { StatusBadge } from '@/components/shared/status-badge'
import { Card, CardHeader } from '@/components/ui/primitives'
import { activityDisplayStatus, api, type Analytics } from '@/lib/api'
import { useCan, useCurrentUser, useMeta } from '@/lib/hooks'
import {
  formatDateTime,
  formatMoney,
  formatMoneyCompact,
  formatPercent,
  relativeDay,
} from '@/lib/utils'
import type { Activity } from '@/types'

function SalesKpis({ data }: { data: Analytics }) {
  const { kpis, previous } = data
  const period = 'vs previous period'
  return (
    <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard
        label="Total leads"
        value={String(kpis.totalLeads)}
        delta={kpis.totalLeads - previous.totalLeads}
        sub={period}
        formula="Eligible leads created in the selected period and filters."
      />
      <KpiCard
        label="New leads"
        value={String(kpis.newLeads)}
        delta={kpis.newLeads - previous.newLeads}
        sub={period}
        formula="Leads created in the period that are still in New status."
      />
      <KpiCard
        label="Qualified leads"
        value={String(kpis.qualifiedLeads)}
        delta={kpis.qualifiedLeads - previous.qualifiedLeads}
        sub={period}
        formula="Leads created in the period that are in Qualified status."
      />
      <KpiCard
        label="Conversion rate"
        value={formatPercent(kpis.conversionRate)}
        delta={Number((kpis.conversionRate - previous.conversionRate).toFixed(1))}
        deltaFormat={(v) => `${v} pts`}
        sub={period}
        formula="Converted leads ÷ eligible leads × 100."
      />
      <KpiCard
        label="Open opportunities"
        value={String(kpis.openOpportunities)}
        sub={`${formatMoneyCompact(kpis.openValue)} in pipeline`}
        formula="Deals that are not Won or Lost, whatever the date range."
      />
      <KpiCard
        label="Won deals"
        value={String(kpis.wonDeals)}
        delta={kpis.wonDeals - previous.wonDeals}
        sub={period}
        formula="Deals marked Won in the selected period."
      />
      <KpiCard
        label="Revenue"
        value={formatMoneyCompact(kpis.revenue)}
        delta={kpis.revenue - previous.revenue}
        deltaFormat={formatMoneyCompact}
        sub={period}
        formula="Total value of Won deals in the period. This is bookings until finance confirms the recognition policy."
      />
      <KpiCard
        label="Target achievement"
        value={formatPercent(kpis.targetAchievement)}
        sub={`of ${formatMoneyCompact(kpis.target)} target`}
        formula="Revenue ÷ sales target for the period × 100."
      />
    </section>
  )
}

function ActivityList({
  items,
  empty,
  showRelative,
}: {
  items: Activity[]
  empty: string
  showRelative?: boolean
}) {
  if (!items.length)
    return <EmptyState icon={CalendarCheck} title="Nothing here" description={empty} />
  return (
    <ul className="divide-y divide-line px-6">
      {items.map((a) => {
        const Icon = ACTIVITY_ICONS[a.type]
        const status = activityDisplayStatus(a)
        return (
          <li key={a.id} className="flex items-start gap-2 py-2">
            <Icon className="mt-0.5 size-4 shrink-0 text-ink-soft" aria-label={a.type} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-base text-ink">{a.subject}</p>
              <p className="truncate text-xs text-ink-soft">
                {showRelative ? relativeDay(a.dueAt) : formatDateTime(a.dueAt)} · {a.relatedName}
              </p>
            </div>
            {status === 'Overdue' && <StatusBadge status="Overdue" />}
          </li>
        )
      })}
    </ul>
  )
}

export function DashboardPage() {
  const filters = useAnalyticsFilters()
  const can = useCan()
  const meta = useMeta()
  const { data: me } = useCurrentUser()
  const query = useQuery({
    queryKey: ['analytics', filters.filters],
    queryFn: () => api.analytics(filters.filters),
    placeholderData: (previous) => previous,
  })
  const data = query.data
  const showSales = can('deals.view') || can('sales.view')
  const showTickets = can('tickets.view')
  const org = meta.org?.timezone

  return (
    <>
      <PageHeader
        title={`Hello, ${me?.name.split(' ')[0] ?? 'there'}`}
        description={`Here's how things stand${org ? `. Times are in ${org}` : ''}.`}
      />
      {showSales && <AnalyticsFilterBar state={filters} />}
      {query.error ? (
        <Card>
          <ErrorState error={query.error} onRetry={query.refetch} />
        </Card>
      ) : !data ? (
        <PageSkeleton />
      ) : (
        <>
          {showSales && <SalesKpis data={data} />}

          {showSales && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <ChartCard
                className="lg:col-span-2"
                title="Monthly sales trend"
                description="Won deal value, last 6 months"
                summary={`This month: ${formatMoney(data.trend[data.trend.length - 1].revenue)} won from ${data.trend[data.trend.length - 1].deals} ${data.trend[data.trend.length - 1].deals === 1 ? 'deal' : 'deals'}.`}
              >
                <TrendChart
                  label="Line chart of monthly won revenue against the monthly target"
                  data={data.trend}
                  x="month"
                  format={formatMoneyCompact}
                  series={[
                    { key: 'revenue', label: 'Revenue' },
                    { key: 'target', label: 'Target', color: 'var(--color-chart-3)' },
                  ]}
                />
              </ChartCard>
              <ChartCard
                title="Sales pipeline"
                description="Open deal value by stage"
                summary={`${data.kpis.openOpportunities} open deals worth ${formatMoney(data.kpis.openValue)}.`}
              >
                <BarsChart
                  label="Bar chart of open deal value by pipeline stage"
                  data={data.pipeline}
                  category="stage"
                  format={formatMoneyCompact}
                  series={[{ key: 'value', label: 'Value' }]}
                  categoryWidth={96}
                />
              </ChartCard>
            </div>
          )}

          {showSales && (
            <Card>
              <CardHeader
                title="Team performance"
                description="Revenue against target in the selected period"
              />
              <div className="overflow-x-auto p-2 pt-4">
                <table className="w-full min-w-[560px] text-left text-base">
                  <caption className="sr-only">Team performance</caption>
                  <thead>
                    <tr className="border-b border-line text-sm text-ink-soft">
                      <th scope="col" className="px-4 py-2 font-medium">
                        Salesperson
                      </th>
                      <th scope="col" className="px-4 py-2 text-right font-medium">
                        Revenue
                      </th>
                      <th scope="col" className="w-1/3 px-4 py-2 font-medium">
                        Target achievement
                      </th>
                      <th scope="col" className="px-4 py-2 text-right font-medium">
                        Won
                      </th>
                      <th scope="col" className="px-4 py-2 text-right font-medium">
                        Open
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.salespeople.map((p) => (
                      <tr key={p.id} className="border-b border-line last:border-0">
                        <td className="px-4 py-2">
                          <UserName name={p.name} />
                        </td>
                        <td className="tnum px-4 py-2 text-right">
                          {formatMoneyCompact(p.revenue)}
                        </td>
                        <td className="px-4 py-2">
                          <span className="flex items-center gap-2">
                            <ProgressBar
                              value={p.achievement}
                              label={`${p.name} target achievement`}
                            />
                            <span className="tnum w-12 shrink-0 text-right text-sm text-ink-soft">
                              {Math.round(p.achievement)}%
                            </span>
                          </span>
                        </td>
                        <td className="tnum px-4 py-2 text-right">{p.won}</td>
                        <td className="tnum px-4 py-2 text-right">{p.open}</td>
                      </tr>
                    ))}
                    {!data.salespeople.length && (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-sm text-ink-soft">
                          No salespeople match these filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="pb-2">
              <CardHeader
                title="Upcoming follow-ups"
                action={
                  can('activities.view') ? (
                    <Link
                      to="/activities"
                      className="rounded-chip text-sm text-primary-ink hover:underline"
                    >
                      View all
                    </Link>
                  ) : undefined
                }
              />
              <div className="pt-2">
                <ActivityList
                  items={data.upcoming}
                  showRelative
                  empty="No follow-ups are scheduled."
                />
              </div>
            </Card>
            <Card className="pb-2">
              <CardHeader title="Recent activities" />
              <div className="pt-2">
                <ActivityList
                  items={data.recentActivities}
                  empty="Completed activities will appear here."
                />
              </div>
            </Card>
            {(showTickets || can('reports.view')) && (
              <Card className="pb-4">
                <CardHeader
                  title="Support tickets"
                  description="Raised in the selected period"
                  action={
                    showTickets ? (
                      <Link
                        to="/support"
                        className="rounded-chip text-sm text-primary-ink hover:underline"
                      >
                        Open queue
                      </Link>
                    ) : undefined
                  }
                />
                <ul className="flex flex-col gap-2 px-6 pt-4">
                  {data.ticketsByStatus.map((t) => (
                    <li key={t.status} className="flex items-center justify-between gap-2">
                      <StatusBadge status={t.status} />
                      <span className="tnum font-medium">{t.count}</span>
                    </li>
                  ))}
                </ul>
                <p className="mx-6 mt-4 flex items-center gap-1 border-t border-line pt-2 text-sm text-ink-soft">
                  <Clock className="size-4" aria-hidden />
                  Resolution rate {formatPercent(data.kpis.ticketResolutionRate)} ·{' '}
                  {data.kpis.overdueActivities} overdue activities
                </p>
              </Card>
            )}
          </div>
        </>
      )}
    </>
  )
}
