import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AnalyticsFilterBar, useAnalyticsFilters } from '@/components/shared/analytics-filters'
import { BarsChart, ProgressBar, TrendChart } from '@/components/shared/charts'
import { ChartCard, KpiCard, PageHeader } from '@/components/shared/page'
import { ErrorState, PageSkeleton, UserName } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, Tabs } from '@/components/ui/primitives'
import { api, type Analytics } from '@/lib/api'
import { useCan } from '@/lib/hooks'
import { cn, downloadCsv, formatMoney, formatMoneyCompact, formatPercent } from '@/lib/utils'

function useAnalytics() {
  const filters = useAnalyticsFilters()
  const query = useQuery({
    queryKey: ['analytics', filters.filters],
    queryFn: () => api.analytics(filters.filters),
    placeholderData: (previous) => previous,
  })
  return { filters, query }
}

function SimpleTable<T extends Record<string, string | number>>({
  caption,
  rows,
  columns,
}: {
  caption: string
  rows: T[]
  columns: {
    key: keyof T & string
    header: string
    format?: (v: never) => ReactNode
    numeric?: boolean
  }[]
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-base">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-sm text-ink-soft">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cn('px-4 py-2 font-medium whitespace-nowrap', c.numeric && 'text-right')}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-line last:border-0">
              {columns.map((c) => (
                <td key={c.key} className={cn('px-4 py-2', c.numeric && 'tnum text-right')}>
                  {c.format ? c.format(row[c.key] as never) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan={columns.length} className="px-4 py-6 text-center text-sm text-ink-soft">
                No data for these filters.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export function SalesPage() {
  const { filters, query } = useAnalytics()
  const data = query.data
  return (
    <>
      <PageHeader
        title="Sales"
        description="Targets, revenue, forecast and win/loss across the team."
      />
      <AnalyticsFilterBar state={filters} show={['team', 'owner', 'source']} />
      {query.error ? (
        <Card>
          <ErrorState error={query.error} onRetry={query.refetch} />
        </Card>
      ) : !data ? (
        <PageSkeleton />
      ) : (
        <>
          <section aria-label="Sales summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Revenue"
              value={formatMoneyCompact(data.kpis.revenue)}
              delta={data.kpis.revenue - data.previous.revenue}
              deltaFormat={formatMoneyCompact}
              sub="vs previous period"
              formula="Total value of Won deals in the period."
            />
            <KpiCard
              label="Target achievement"
              value={formatPercent(data.kpis.targetAchievement)}
              sub={`of ${formatMoneyCompact(data.kpis.target)} target`}
              formula="Revenue ÷ sales target for the period × 100."
            />
            <KpiCard
              label="Win rate"
              value={formatPercent(data.winRate)}
              sub={`${data.wonCount} won · ${data.lostCount} lost`}
              formula="Won deals ÷ (Won + Lost deals) closed in the period × 100."
            />
            <KpiCard
              label="Pipeline value"
              value={formatMoneyCompact(data.kpis.openValue)}
              sub={`${data.kpis.openOpportunities} open deals`}
              formula="Total value of deals that are not Won or Lost."
            />
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <ChartCard
              className="lg:col-span-2"
              title="Revenue by month"
              description="Won deal value against the monthly target"
            >
              <TrendChart
                label="Line chart of monthly revenue against target"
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
              title="Forecast"
              description="Open deals by expected close month"
              summary="Weighted = value × probability of each deal."
            >
              <BarsChart
                label="Column chart of pipeline and weighted forecast for the next three months"
                data={data.forecast}
                category="month"
                layout="horizontal"
                format={formatMoneyCompact}
                series={[
                  { key: 'pipeline', label: 'Pipeline' },
                  { key: 'weighted', label: 'Weighted', color: 'var(--color-chart-2)' },
                ]}
              />
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="pb-2">
              <CardHeader title="Revenue by team" />
              <ul className="flex flex-col gap-4 px-6 py-4">
                {data.revenueByTeam.map((t) => {
                  const pct = t.target ? (t.revenue / t.target) * 100 : 0
                  return (
                    <li key={t.id}>
                      <div className="mb-1 flex items-baseline justify-between gap-2">
                        <span className="font-medium">{t.team}</span>
                        <span className="tnum text-sm text-ink-soft">
                          {formatMoneyCompact(t.revenue)} of {formatMoneyCompact(t.target)} ·{' '}
                          {Math.round(pct)}%
                        </span>
                      </div>
                      <ProgressBar value={pct} label={`${t.team} target achievement`} />
                    </li>
                  )
                })}
                {!data.revenueByTeam.length && (
                  <li className="text-center text-sm text-ink-soft">
                    No team data for these filters.
                  </li>
                )}
              </ul>
            </Card>
            <Card className="pb-2">
              <CardHeader title="Top customers" description="By won value in the period" />
              <ol className="divide-y divide-line px-6 pt-2">
                {data.topCustomers.map((c, i) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                    <span className="min-w-0 truncate">
                      <span className="tnum mr-2 text-ink-soft">{i + 1}.</span>
                      <Link to={`/accounts/${c.id}`} className="rounded-chip hover:underline">
                        {c.name}
                      </Link>
                    </span>
                    <span className="tnum font-medium">{formatMoneyCompact(c.revenue)}</span>
                  </li>
                ))}
                {!data.topCustomers.length && (
                  <li className="py-6 text-center text-sm text-ink-soft">
                    No won deals in this period.
                  </li>
                )}
              </ol>
            </Card>
          </div>

          <Card className="pb-2">
            <CardHeader
              title="Top-performing executives"
              description="Sorted by revenue in the period"
            />
            <div className="p-2 pt-4">
              <SimpleTable
                caption="Salesperson performance"
                rows={data.salespeople.map((p) => ({
                  name: p.name,
                  team: p.team,
                  revenue: p.revenue,
                  target: p.target,
                  achievement: p.achievement,
                  won: p.won,
                  lost: p.lost,
                }))}
                columns={[
                  {
                    key: 'name',
                    header: 'Executive',
                    format: (v: string) => <UserName name={v} />,
                  },
                  { key: 'team', header: 'Team' },
                  {
                    key: 'revenue',
                    header: 'Revenue',
                    numeric: true,
                    format: formatMoney as (v: never) => string,
                  },
                  {
                    key: 'target',
                    header: 'Target',
                    numeric: true,
                    format: formatMoney as (v: never) => string,
                  },
                  {
                    key: 'achievement',
                    header: 'Achieved',
                    numeric: true,
                    format: formatPercent as (v: never) => string,
                  },
                  { key: 'won', header: 'Won', numeric: true },
                  { key: 'lost', header: 'Lost', numeric: true },
                ]}
              />
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard title="Why we win" description="Reasons on Won deals">
              <BarsChart
                label="Bar chart of reasons for won deals"
                data={data.wonReasons}
                category="reason"
                format={String}
                height={176}
                series={[{ key: 'count', label: 'Deals', color: 'var(--color-chart-1)' }]}
              />
            </ChartCard>
            <ChartCard title="Why we lose" description="Reasons on Lost deals">
              <BarsChart
                label="Bar chart of reasons for lost deals"
                data={data.lostReasons}
                category="reason"
                format={String}
                height={176}
                series={[{ key: 'count', label: 'Deals', color: 'var(--color-chart-2)' }]}
              />
            </ChartCard>
          </div>
        </>
      )}
    </>
  )
}

function DownloadButton({ filename, rows }: { filename: string; rows: Record<string, unknown>[] }) {
  return (
    <Button size="sm" disabled={!rows.length} onClick={() => downloadCsv(filename, rows)}>
      <Download aria-hidden />
      CSV
    </Button>
  )
}

function ReportBody({
  title,
  description,
  summary,
  download,
  chart,
  table,
}: {
  title: string
  description: string
  summary?: string
  download: ReactNode
  chart: ReactNode
  table: ReactNode
}) {
  return (
    <div className="flex flex-col gap-4">
      <ChartCard title={title} description={description} action={download} summary={summary}>
        {chart}
      </ChartCard>
      <Card className="p-2">{table}</Card>
    </div>
  )
}

function buildTabs(d: Analytics, ticketsVisible: boolean) {
  const best = d.leadSources[0]
  const tabs = [
    {
      value: 'sources',
      label: 'Lead source',
      content: (
        <ReportBody
          title="Lead source"
          description="Leads created in the period, by source"
          summary={
            best?.total ? `${best.source} brought the most leads: ${best.total}.` : undefined
          }
          download={
            <DownloadButton
              filename="lead-sources.csv"
              rows={d.leadSources.map((s) => ({
                Source: s.source,
                Leads: s.total,
                Converted: s.converted,
                'Conversion %': s.rate.toFixed(1),
              }))}
            />
          }
          chart={
            <BarsChart
              label="Bar chart of leads by source"
              data={d.leadSources}
              category="source"
              format={String}
              series={[{ key: 'total', label: 'Leads' }]}
              categoryWidth={88}
            />
          }
          table={
            <SimpleTable
              caption="Lead source report"
              rows={d.leadSources}
              columns={[
                { key: 'source', header: 'Source' },
                { key: 'total', header: 'Leads', numeric: true },
                { key: 'converted', header: 'Converted', numeric: true },
                {
                  key: 'rate',
                  header: 'Conversion',
                  numeric: true,
                  format: formatPercent as (v: never) => string,
                },
              ]}
            />
          }
        />
      ),
    },
    {
      value: 'funnel',
      label: 'Conversion funnel',
      content: (
        <ReportBody
          title="Lead conversion funnel"
          description="How far the period's leads have progressed"
          summary={`Conversion rate: ${formatPercent(d.kpis.conversionRate)} (converted ÷ eligible leads).`}
          download={
            <DownloadButton
              filename="lead-funnel.csv"
              rows={d.funnel.map((f) => ({ Stage: f.stage, Leads: f.count }))}
            />
          }
          chart={
            <BarsChart
              label="Funnel of leads by furthest stage reached"
              data={d.funnel}
              category="stage"
              format={String}
              series={[{ key: 'count', label: 'Leads' }]}
              categoryWidth={88}
            />
          }
          table={
            <SimpleTable
              caption="Lead funnel"
              rows={d.funnel}
              columns={[
                { key: 'stage', header: 'Stage' },
                { key: 'count', header: 'Leads', numeric: true },
              ]}
            />
          }
        />
      ),
    },
    {
      value: 'aging',
      label: 'Pipeline aging',
      content: (
        <ReportBody
          title="Pipeline aging"
          description="Average age of open deals by stage, in days"
          download={
            <DownloadButton
              filename="pipeline-aging.csv"
              rows={d.aging.map((a) => ({
                Stage: a.stage,
                Deals: a.deals,
                'Average days': a.averageDays,
                'Over 30 days': a.over30,
              }))}
            />
          }
          chart={
            <BarsChart
              label="Bar chart of average open deal age by stage"
              data={d.aging}
              category="stage"
              format={(v) => `${v}d`}
              series={[{ key: 'averageDays', label: 'Average days' }]}
            />
          }
          table={
            <SimpleTable
              caption="Pipeline aging"
              rows={d.aging}
              columns={[
                { key: 'stage', header: 'Stage' },
                { key: 'deals', header: 'Open deals', numeric: true },
                { key: 'averageDays', header: 'Average days', numeric: true },
                { key: 'over30', header: 'Over 30 days', numeric: true },
              ]}
            />
          }
        />
      ),
    },
    {
      value: 'revenue',
      label: 'Revenue & target',
      content: (
        <ReportBody
          title="Revenue and target achievement"
          description="Won deal value against the monthly target"
          summary={`Selected period: ${formatMoney(d.kpis.revenue)} against a target of ${formatMoney(d.kpis.target)} (${formatPercent(d.kpis.targetAchievement)}).`}
          download={
            <DownloadButton
              filename="revenue-target.csv"
              rows={d.trend.map((t) => ({
                Month: t.month,
                Revenue: t.revenue,
                Target: t.target,
                Deals: t.deals,
              }))}
            />
          }
          chart={
            <TrendChart
              label="Line chart of revenue against target by month"
              data={d.trend}
              x="month"
              format={formatMoneyCompact}
              series={[
                { key: 'revenue', label: 'Revenue' },
                { key: 'target', label: 'Target', color: 'var(--color-chart-3)' },
              ]}
            />
          }
          table={
            <SimpleTable
              caption="Revenue by month"
              rows={d.trend}
              columns={[
                { key: 'month', header: 'Month' },
                {
                  key: 'revenue',
                  header: 'Revenue',
                  numeric: true,
                  format: formatMoney as (v: never) => string,
                },
                {
                  key: 'target',
                  header: 'Target',
                  numeric: true,
                  format: formatMoney as (v: never) => string,
                },
                { key: 'deals', header: 'Won deals', numeric: true },
              ]}
            />
          }
        />
      ),
    },
    {
      value: 'people',
      label: 'Salesperson',
      content: (
        <ReportBody
          title="Salesperson performance"
          description="Revenue in the selected period"
          download={
            <DownloadButton
              filename="salesperson-performance.csv"
              rows={d.salespeople.map((p) => ({
                Name: p.name,
                Team: p.team,
                Leads: p.leads,
                Converted: p.converted,
                Won: p.won,
                Lost: p.lost,
                Revenue: p.revenue,
                Target: p.target,
              }))}
            />
          }
          chart={
            <BarsChart
              label="Bar chart of revenue by salesperson"
              data={d.salespeople}
              category="name"
              format={formatMoneyCompact}
              series={[{ key: 'revenue', label: 'Revenue' }]}
              categoryWidth={104}
            />
          }
          table={
            <SimpleTable
              caption="Salesperson performance"
              rows={d.salespeople.map((p) => ({
                name: p.name,
                leads: p.leads,
                converted: p.converted,
                won: p.won,
                lost: p.lost,
                open: p.open,
                revenue: p.revenue,
              }))}
              columns={[
                { key: 'name', header: 'Name' },
                { key: 'leads', header: 'Leads', numeric: true },
                { key: 'converted', header: 'Converted', numeric: true },
                { key: 'won', header: 'Won', numeric: true },
                { key: 'lost', header: 'Lost', numeric: true },
                { key: 'open', header: 'Open', numeric: true },
                {
                  key: 'revenue',
                  header: 'Revenue',
                  numeric: true,
                  format: formatMoney as (v: never) => string,
                },
              ]}
            />
          }
        />
      ),
    },
    {
      value: 'customers',
      label: 'Customer activity',
      content: (
        <div className="grid gap-4 sm:grid-cols-3">
          <KpiCard
            label="Accounts"
            value={String(d.customerActivity.total)}
            formula="All accounts within your access and filters."
          />
          <KpiCard
            label="Engaged in last 30 days"
            value={String(d.customerActivity.engaged)}
            formula="Accounts with a completed activity, on the account or its deals, in the last 30 days."
          />
          <KpiCard
            label="Retention indicator"
            value={formatPercent(d.customerActivity.retention)}
            formula="Engaged accounts ÷ all accounts × 100. A signal of attention only, not a measure of contract renewal."
          />
        </div>
      ),
    },
  ]
  if (ticketsVisible) {
    tabs.push({
      value: 'tickets',
      label: 'Support tickets',
      content: (
        <ReportBody
          title="Support tickets"
          description="Tickets raised in the period, by status"
          summary={`Resolution rate ${formatPercent(d.kpis.ticketResolutionRate)}. Average time to resolve: ${d.avgResolutionDays.toFixed(1)} days.`}
          download={
            <DownloadButton
              filename="support-tickets.csv"
              rows={d.ticketsByCategory.map((c) => ({ Category: c.category, Tickets: c.count }))}
            />
          }
          chart={
            <BarsChart
              label="Column chart of tickets by status"
              data={d.ticketsByStatus}
              category="status"
              layout="horizontal"
              format={String}
              series={[{ key: 'count', label: 'Tickets' }]}
            />
          }
          table={
            <SimpleTable
              caption="Tickets by category"
              rows={d.ticketsByCategory}
              columns={[
                { key: 'category', header: 'Category' },
                { key: 'count', header: 'Tickets', numeric: true },
              ]}
            />
          }
        />
      ),
    })
  }
  return tabs
}

export function ReportsPage() {
  const { filters, query } = useAnalytics()
  const [tab, setTab] = useState('sources')
  const can = useCan()
  return (
    <>
      <PageHeader title="Reports" description="Filter, read and download CRM reports." />
      <AnalyticsFilterBar state={filters} show={['team', 'owner', 'source']} />
      {query.error ? (
        <Card>
          <ErrorState error={query.error} onRetry={query.refetch} />
        </Card>
      ) : !query.data ? (
        <PageSkeleton />
      ) : (
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={buildTabs(query.data, can('tickets.view') || can('reports.view'))}
        />
      )}
    </>
  )
}
