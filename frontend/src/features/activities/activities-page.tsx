import { useQuery } from '@tanstack/react-query'
import { CalendarCheck, CalendarDays, ChevronLeft, ChevronRight, List, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ACTIVITY_ICONS,
  ActivityFormDrawer,
  ActivityRowActions,
} from '@/components/shared/activity'
import { DataTable, FilterBar, type Column } from '@/components/shared/data-table'
import { PageHeader } from '@/components/shared/page'
import { EmptyState, ErrorState, UserName } from '@/components/shared/states'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Card, Skeleton } from '@/components/ui/primitives'
import { api } from '@/lib/api'
import { useCan, useListState, useMeta } from '@/lib/hooks'
import { cn, formatDateTime } from '@/lib/utils'
import {
  ACTIVITY_TYPES,
  type Activity,
  type ActivityDisplayStatus,
  type RelatedType,
} from '@/types'

type Row = Activity & { displayStatus: ActivityDisplayStatus }

const FILTERS = ['type', 'status', 'ownerId']
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function relatedHref(type: RelatedType, id: string) {
  if (type === 'lead') return `/leads/${id}`
  if (type === 'account') return `/accounts/${id}`
  if (type === 'contact') return `/contacts/${id}`
  return `/opportunities?deal=${id}`
}

function Calendar({ rows }: { rows: Row[] }) {
  const [cursor, setCursor] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const lead = (new Date(year, month, 1).getDay() + 6) % 7
  const days = new Date(year, month + 1, 0).getDate()
  const cells = Array.from(
    { length: Math.ceil((lead + days) / 7) * 7 },
    (_, i) => new Date(year, month, i - lead + 1),
  )
  const today = new Date().toDateString()

  return (
    <Card className="p-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-md font-semibold" aria-live="polite">
          {cursor.toLocaleString('en-IN', { month: 'long', year: 'numeric' })}
        </h2>
        <div className="flex gap-1">
          <Button
            size="icon-sm"
            aria-label="Previous month"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <Button
            size="sm"
            onClick={() => setCursor(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}
          >
            Today
          </Button>
          <Button
            size="icon-sm"
            aria-label="Next month"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <div className="grid min-w-[720px] grid-cols-7 gap-px overflow-hidden rounded-control border border-line bg-line">
          {WEEKDAYS.map((d) => (
            <div key={d} className="bg-surface-muted px-2 py-1 text-xs font-medium text-ink-soft">
              {d}
            </div>
          ))}
          {cells.map((date) => {
            const items = rows.filter(
              (a) => new Date(a.dueAt).toDateString() === date.toDateString(),
            )
            const outside = date.getMonth() !== month
            const isToday = date.toDateString() === today
            return (
              <div
                key={date.toISOString()}
                className={cn('min-h-24 p-1', outside ? 'bg-surface-muted' : 'bg-surface')}
              >
                <p
                  className={cn(
                    'tnum mb-1 inline-flex size-6 items-center justify-center rounded-full text-xs',
                    isToday
                      ? 'bg-primary font-semibold text-on-primary'
                      : outside
                        ? 'text-ink-soft/80'
                        : 'text-ink-soft',
                  )}
                >
                  {date.getDate()}
                </p>
                <ul className="flex flex-col gap-0.5">
                  {items.slice(0, 3).map((a) => {
                    const Icon = ACTIVITY_ICONS[a.type]
                    return (
                      <li key={a.id}>
                        <Link
                          to={relatedHref(a.relatedType, a.relatedId)}
                          title={`${a.subject} (${a.displayStatus})`}
                          className={cn(
                            'flex items-center gap-1 truncate rounded-chip px-1 py-0.5 text-xs hover:underline',
                            a.displayStatus === 'Overdue'
                              ? 'bg-danger-tint text-danger-ink'
                              : a.displayStatus === 'Completed'
                                ? 'bg-success-tint text-success-ink'
                                : a.displayStatus === 'Cancelled'
                                  ? 'text-ink-soft line-through'
                                  : 'bg-blue-tint text-blue-ink',
                          )}
                        >
                          <Icon className="size-3 shrink-0" aria-hidden />
                          <span className="truncate">{a.subject}</span>
                        </Link>
                      </li>
                    )
                  })}
                  {items.length > 3 && (
                    <li className="px-1 text-xs text-ink-soft">+{items.length - 3} more</li>
                  )}
                </ul>
              </div>
            )
          })}
        </div>
      </div>
    </Card>
  )
}

export function ActivitiesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const view = searchParams.get('view') === 'calendar' ? 'calendar' : 'list'
  const state = useListState({ sortBy: 'dueAt', sortDir: 'desc' })
  const meta = useMeta()
  const can = useCan()
  const [adding, setAdding] = useState(false)
  const params = state.listParams(FILTERS)
  const effective = view === 'calendar' ? { ...params, page: 1, pageSize: 2000 } : params
  const query = useQuery({
    queryKey: ['activities', effective],
    queryFn: () => api.activities.list(effective),
  })

  const setView = (v: string) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (v === 'calendar') next.set('view', v)
        else next.delete('view')
        next.delete('page')
        return next
      },
      { replace: true },
    )

  const columns: Column<Row>[] = [
    {
      key: 'subject',
      header: 'Activity',
      sortable: true,
      fixed: true,
      render: (a) => {
        const Icon = ACTIVITY_ICONS[a.type]
        return (
          <span className="flex min-w-56 items-start gap-2">
            <Icon className="mt-0.5 size-4 shrink-0 text-ink-soft" aria-label={a.type} />
            <span>
              <span className="block font-medium">{a.subject}</span>
              <Link
                to={relatedHref(a.relatedType, a.relatedId)}
                className="rounded-chip text-sm text-ink-soft hover:underline"
              >
                {a.relatedName}
              </Link>
            </span>
          </span>
        )
      },
    },
    {
      key: 'displayStatus',
      header: 'Status',
      sortable: true,
      render: (a) => <StatusBadge status={a.displayStatus} />,
    },
    {
      key: 'priority',
      header: 'Priority',
      sortable: true,
      render: (a) => <StatusBadge status={a.priority} />,
    },
    {
      key: 'dueAt',
      header: 'Due',
      sortable: true,
      render: (a) => <span className="whitespace-nowrap">{formatDateTime(a.dueAt)}</span>,
    },
    {
      key: 'ownerId',
      header: 'Assigned to',
      render: (a) => <UserName name={meta.userName(a.ownerId)} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      fixed: true,
      render: (a) => <ActivityRowActions activity={a} />,
    },
  ]

  return (
    <>
      <PageHeader
        title="Activities"
        description="Calls, emails, meetings, tasks and follow-ups."
        actions={
          <>
            <div
              role="group"
              aria-label="View"
              className="flex rounded-control border border-line bg-surface p-0.5"
            >
              <Button
                variant={view === 'list' ? 'primary' : 'ghost'}
                size="sm"
                aria-pressed={view === 'list'}
                onClick={() => setView('list')}
              >
                <List aria-hidden />
                List
              </Button>
              <Button
                variant={view === 'calendar' ? 'primary' : 'ghost'}
                size="sm"
                aria-pressed={view === 'calendar'}
                onClick={() => setView('calendar')}
              >
                <CalendarDays aria-hidden />
                Calendar
              </Button>
            </div>
            {can('activities.manage') && (
              <Button variant="primary" onClick={() => setAdding(true)}>
                <Plus aria-hidden />
                New activity
              </Button>
            )}
          </>
        }
      />
      <FilterBar
        state={state}
        searchLabel="Search activities"
        filters={[
          {
            key: 'status',
            label: 'Status',
            options: ['Pending', 'Overdue', 'Completed', 'Cancelled'].map((v) => ({
              value: v,
              label: v,
            })),
          },
          {
            key: 'type',
            label: 'Type',
            options: ACTIVITY_TYPES.map((v) => ({ value: v, label: v })),
          },
          {
            key: 'ownerId',
            label: 'Assigned to',
            options: meta.users
              .filter((u) => u.status === 'Active')
              .map((u) => ({ value: u.id, label: u.name })),
          },
        ]}
      />
      {view === 'calendar' ? (
        query.isLoading ? (
          <Skeleton className="h-96 rounded-card" />
        ) : query.error ? (
          <Card>
            <ErrorState error={query.error} onRetry={query.refetch} />
          </Card>
        ) : (
          <Calendar rows={query.data?.data ?? []} />
        )
      ) : (
        <Card>
          <DataTable
            caption="Activities"
            columns={columns}
            query={query}
            state={state}
            empty={
              <EmptyState
                icon={CalendarCheck}
                title="No activities found"
                description="Nothing matches right now. Change the filters or schedule something new."
              />
            }
          />
        </Card>
      )}
      <ActivityFormDrawer open={adding} onOpenChange={setAdding} />
    </>
  )
}
