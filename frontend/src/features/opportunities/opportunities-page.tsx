import { useQuery } from '@tanstack/react-query'
import { CalendarDays, Handshake, KanbanSquare, Pencil, Plus, Table2 } from 'lucide-react'
import { useState, type DragEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { ActivityTimeline } from '@/components/shared/activity'
import { DataTable, FilterBar, type Column } from '@/components/shared/data-table'
import { FormDrawer, type FieldDef } from '@/components/shared/form-drawer'
import { DetailList, PageHeader } from '@/components/shared/page'
import { EmptyState, ErrorState, UserAvatar, UserName } from '@/components/shared/states'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Dialog, Drawer } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/field'
import { Card, Skeleton } from '@/components/ui/primitives'
import { Select } from '@/components/ui/select'
import { api } from '@/lib/api'
import { useApiMutation, useCan, useCurrentUser, useListState, useMeta } from '@/lib/hooks'
import {
  cn,
  daysFromNow,
  formatDate,
  formatDateTime,
  formatMoney,
  formatMoneyCompact,
  toDateInput,
} from '@/lib/utils'
import { DEAL_STAGES, type DealStage, type Opportunity } from '@/types'

type DealRow = Opportunity & { accountName: string }

const dealSchema = z.object({
  name: z.string().trim().min(1, 'Enter a deal name'),
  accountId: z.string().min(1, 'Choose an account'),
  contactId: z.string().optional(),
  amount: z.coerce.number({ error: 'Enter an amount' }).positive('Enter an amount above 0'),
  closeDate: z.string().min(1, 'Choose a close date'),
  probability: z.coerce
    .number({ error: 'Enter a percentage' })
    .min(0, 'Use 0 to 100')
    .max(100, 'Use 0 to 100'),
  ownerId: z.string().min(1, 'Choose an owner'),
  source: z.string().min(1, 'Choose a source'),
  competitor: z.string().optional(),
  nextAction: z.string().optional(),
  notes: z.string().optional(),
})

function DealFormDrawer({
  open,
  onOpenChange,
  deal,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  deal?: Opportunity
}) {
  const meta = useMeta()
  const { data: me } = useCurrentUser()
  const [accountId, setAccountId] = useState(deal?.accountId ?? '')
  const { data: accounts = [] } = useQuery({
    queryKey: ['account-options'],
    queryFn: api.accounts.options,
    enabled: open,
  })
  const { data: contacts = [] } = useQuery({
    queryKey: ['contact-options', accountId],
    queryFn: () => api.contacts.options(accountId),
    enabled: open && !!accountId,
  })
  const create = useApiMutation(api.deals.create, { success: 'Deal created' })
  const update = useApiMutation(
    ({ id, input }: { id: string; input: Partial<Opportunity> }) => api.deals.update(id, input),
    { success: 'Deal updated' },
  )

  const fields: FieldDef[] = [
    { section: 'Deal', name: 'name', label: 'Deal name', required: true },
    {
      section: 'Deal',
      name: 'accountId',
      label: 'Account',
      type: 'select',
      required: true,
      half: true,
      options: accounts,
    },
    {
      section: 'Deal',
      name: 'contactId',
      label: 'Primary contact',
      type: 'select',
      half: true,
      options: contacts,
      placeholder: accountId ? 'Select contact' : 'Choose an account first',
    },
    {
      section: 'Value',
      name: 'amount',
      label: 'Deal value (₹)',
      type: 'number',
      required: true,
      half: true,
    },
    {
      section: 'Value',
      name: 'probability',
      label: 'Probability (%)',
      type: 'number',
      required: true,
      half: true,
    },
    {
      section: 'Value',
      name: 'closeDate',
      label: 'Expected close',
      type: 'date',
      required: true,
      half: true,
    },
    {
      section: 'Value',
      name: 'source',
      label: 'Source',
      type: 'select',
      required: true,
      half: true,
      options: meta.master.leadSources.map((v) => ({ value: v, label: v })),
    },
    {
      section: 'Ownership',
      name: 'ownerId',
      label: 'Owner',
      type: 'select',
      required: true,
      half: true,
      options: meta.sellerOptions,
    },
    { section: 'Ownership', name: 'competitor', label: 'Competitor', half: true },
    { section: 'Ownership', name: 'nextAction', label: 'Next action' },
    { section: 'Ownership', name: 'notes', label: 'Notes', type: 'textarea' },
  ]

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={deal ? `Edit ${deal.name}` : 'Add deal'}
      schema={dealSchema}
      fields={fields}
      submitLabel={deal ? 'Save changes' : 'Create deal'}
      watchField={{ name: 'accountId', clear: 'contactId', onChange: setAccountId }}
      defaults={
        deal
          ? { ...deal, contactId: deal.contactId ?? '', closeDate: toDateInput(deal.closeDate) }
          : {
              name: '',
              accountId: '',
              contactId: '',
              amount: '',
              probability: 20,
              closeDate: toDateInput(daysFromNow(30)),
              ownerId: meta.sellerOptions.some((o) => o.value === me?.id) ? me?.id : '',
              source: '',
              competitor: '',
              nextAction: '',
              notes: '',
            }
      }
      onSubmit={(v) => {
        const input = {
          ...v,
          contactId: v.contactId || null,
          closeDate: new Date(v.closeDate).toISOString(),
          competitor: v.competitor ?? '',
          nextAction: v.nextAction ?? '',
          notes: v.notes ?? '',
        }
        return deal
          ? update.mutateAsync({ id: deal.id, input })
          : create.mutateAsync({ ...input, stage: 'Discovery' as DealStage })
      }}
    />
  )
}

/** Collects the reason that Won and Lost require. Used by drag-and-drop and by the deal panel. */
function CloseDealDialog({
  target,
  onClose,
}: {
  target: { id: string; name: string; stage: 'Won' | 'Lost' } | null
  onClose: () => void
}) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const move = useApiMutation(
    ({ id, stage, why }: { id: string; stage: DealStage; why: string }) =>
      api.deals.moveStage(id, stage, why),
    {
      success: (d) => `Deal marked ${d.stage}`,
      onSuccess: () => {
        setReason('')
        setError('')
        onClose()
      },
    },
  )
  return (
    <Dialog
      open={!!target}
      onOpenChange={onClose}
      title={`Mark as ${target?.stage ?? ''}`}
      description={`${target?.name ?? ''}. This closes the deal, and it can't change stage afterwards.`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant={target?.stage === 'Lost' ? 'danger' : 'primary'}
            loading={move.isPending}
            onClick={() => {
              if (!reason.trim()) return setError('Enter a reason')
              if (target) move.mutate({ id: target.id, stage: target.stage, why: reason.trim() })
            }}
          >
            Mark as {target?.stage}
          </Button>
        </>
      }
    >
      <Field
        label={target?.stage === 'Won' ? 'Why did we win?' : 'Why did we lose?'}
        htmlFor="close-reason"
        required
        error={error}
      >
        <Input
          id="close-reason"
          value={reason}
          aria-invalid={!!error}
          onChange={(e) => setReason(e.target.value)}
        />
      </Field>
    </Dialog>
  )
}

function DealPanel({ id, onClose }: { id: string | null; onClose: () => void }) {
  const meta = useMeta()
  const can = useCan()
  const [editing, setEditing] = useState(false)
  const [closing, setClosing] = useState<{
    id: string
    name: string
    stage: 'Won' | 'Lost'
  } | null>(null)
  const query = useQuery({
    queryKey: ['deal', id],
    queryFn: () => api.deals.get(id!),
    enabled: !!id,
  })
  const move = useApiMutation(
    ({ dealId, stage }: { dealId: string; stage: DealStage }) => api.deals.moveStage(dealId, stage),
    { success: (d) => `Moved to ${d.stage}` },
  )
  const data = query.data
  const closed = data?.deal.stage === 'Won' || data?.deal.stage === 'Lost'
  const manage = can('deals.manage')

  return (
    <>
      <Drawer
        open={!!id && !editing}
        onOpenChange={(o) => !o && onClose()}
        title={data?.deal.name ?? 'Deal'}
        description={data?.account?.name}
        footer={
          manage &&
          data && (
            <Button onClick={() => setEditing(true)}>
              <Pencil aria-hidden />
              Edit deal
            </Button>
          )
        }
      >
        {query.isLoading && <Skeleton className="h-64" />}
        {query.error ? <ErrorState error={query.error} onRetry={query.refetch} /> : null}
        {data && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={data.deal.stage} />
              {manage && !closed && (
                <div className="ml-auto w-56">
                  <Select
                    label="Move to stage"
                    placeholder="Move to stage"
                    value={data.deal.stage}
                    options={DEAL_STAGES.map((s) => ({ value: s, label: s }))}
                    onChange={(stage) => {
                      if (stage === data.deal.stage) return
                      if (stage === 'Won' || stage === 'Lost')
                        setClosing({ id: data.deal.id, name: data.deal.name, stage })
                      else move.mutate({ dealId: data.deal.id, stage: stage as DealStage })
                    }}
                  />
                </div>
              )}
            </div>
            <DetailList
              items={[
                {
                  label: 'Value',
                  value: <span className="tnum">{formatMoney(data.deal.amount)}</span>,
                },
                {
                  label: 'Probability',
                  value: <span className="tnum">{data.deal.probability}%</span>,
                },
                { label: 'Expected close', value: formatDate(data.deal.closeDate) },
                { label: 'Owner', value: <UserName name={meta.userName(data.deal.ownerId)} /> },
                {
                  label: 'Account',
                  value: data.account && (
                    <Link
                      to={`/accounts/${data.account.id}`}
                      className="rounded-chip text-primary-ink hover:underline"
                    >
                      {data.account.name}
                    </Link>
                  ),
                },
                {
                  label: 'Primary contact',
                  value: data.contact && (
                    <Link
                      to={`/contacts/${data.contact.id}`}
                      className="rounded-chip text-primary-ink hover:underline"
                    >
                      {data.contact.name}
                    </Link>
                  ),
                },
                { label: 'Source', value: data.deal.source },
                { label: 'Competitor', value: data.deal.competitor },
                { label: 'Next action', value: data.deal.nextAction },
                ...(data.deal.closeReason
                  ? [{ label: `${data.deal.stage} reason`, value: data.deal.closeReason }]
                  : []),
              ]}
            />
            {data.deal.notes && (
              <div>
                <p className="text-sm text-ink-soft">Notes</p>
                <p className="whitespace-pre-wrap">{data.deal.notes}</p>
              </div>
            )}
            <section>
              <h3 className="mb-2 text-base font-semibold">Stage history</h3>
              <ol className="flex flex-col gap-1 text-sm text-ink-soft">
                {[...data.deal.stageHistory].reverse().map((h) => (
                  <li key={h.at + h.to}>
                    <span className="font-medium text-ink">{h.to}</span>
                    {h.from && ` from ${h.from}`} · {formatDateTime(h.at)} ·{' '}
                    {meta.userName(h.byUserId)}
                  </li>
                ))}
              </ol>
            </section>
            <section>
              <h3 className="mb-2 text-base font-semibold">Activity</h3>
              <ActivityTimeline type="opportunity" id={data.deal.id} name={data.deal.name} />
            </section>
          </div>
        )}
      </Drawer>
      {data && <DealFormDrawer open={editing} onOpenChange={setEditing} deal={data.deal} />}
      <CloseDealDialog target={closing} onClose={() => setClosing(null)} />
    </>
  )
}

const CLOSED_LIMIT = 8

function Kanban({ deals, onOpen }: { deals: DealRow[]; onOpen: (id: string) => void }) {
  const can = useCan()
  const meta = useMeta()
  const manage = can('deals.manage')
  const [dragging, setDragging] = useState<string | null>(null)
  const [over, setOver] = useState<DealStage | null>(null)
  const [closing, setClosing] = useState<{
    id: string
    name: string
    stage: 'Won' | 'Lost'
  } | null>(null)
  const move = useApiMutation(
    ({ id, stage }: { id: string; stage: DealStage }) => api.deals.moveStage(id, stage),
    { success: (d) => `Moved to ${d.stage}` },
  )

  const drop = (e: DragEvent, stage: DealStage) => {
    e.preventDefault()
    setOver(null)
    const deal = deals.find((d) => d.id === dragging)
    setDragging(null)
    if (!deal || deal.stage === stage) return
    if (stage === 'Won' || stage === 'Lost') setClosing({ id: deal.id, name: deal.name, stage })
    else move.mutate({ id: deal.id, stage })
  }

  return (
    <>
      <p className="text-sm text-ink-soft">
        {manage
          ? 'Drag a card to change its stage, or open it and use “Move to stage”.'
          : 'Open a card for details.'}
      </p>
      <div className="relative flex gap-2 overflow-x-auto pb-2">
        {DEAL_STAGES.map((stage) => {
          const all = deals
            .filter((d) => d.stage === stage)
            .sort((a, b) =>
              stage === 'Won' || stage === 'Lost'
                ? (b.closedAt ?? '').localeCompare(a.closedAt ?? '')
                : a.closeDate.localeCompare(b.closeDate),
            )
          const closedStage = stage === 'Won' || stage === 'Lost'
          const items = closedStage ? all.slice(0, CLOSED_LIMIT) : all
          const total = all.reduce((s, d) => s + d.amount, 0)
          return (
            <section
              key={stage}
              aria-label={`${stage}: ${all.length} deals`}
              onDragOver={(e) => {
                if (!dragging) return
                e.preventDefault()
                setOver(stage)
              }}
              onDragLeave={() => setOver((s) => (s === stage ? null : s))}
              onDrop={(e) => drop(e, stage)}
              className={cn(
                'flex min-w-44 flex-1 basis-0 flex-col gap-2 rounded-card bg-surface-muted p-2',
                over === stage && 'outline-2 outline-primary-hover',
              )}
            >
              <header className="min-h-14 px-1">
                <h2 className="text-sm font-semibold text-ink">{stage}</h2>
                <p className="tnum text-xs text-ink-soft">
                  {all.length} · {formatMoneyCompact(total)}
                </p>
              </header>
              {items.map((d) => {
                const isClosed = d.stage === 'Won' || d.stage === 'Lost'
                const overdue = !isClosed && new Date(d.closeDate) < new Date()
                return (
                  <article
                    key={d.id}
                    draggable={manage && !isClosed}
                    onDragStart={(e) => {
                      // Firefox starts a drag only when data is set.
                      e.dataTransfer.setData('text/plain', d.id)
                      e.dataTransfer.effectAllowed = 'move'
                      setDragging(d.id)
                    }}
                    onDragEnd={() => setDragging(null)}
                    className={cn(
                      'rounded-control border border-line bg-surface p-2 shadow-card',
                      manage && !isClosed && 'cursor-grab active:cursor-grabbing',
                      dragging === d.id && 'opacity-55',
                    )}
                  >
                    <button
                      onClick={() => onOpen(d.id)}
                      className="block w-full rounded-chip text-left"
                    >
                      <span className="block text-sm font-medium text-ink hover:underline">
                        {d.name}
                      </span>
                    </button>
                    <p className="tnum mt-1 text-base font-semibold">
                      {formatMoneyCompact(d.amount)}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2 text-xs text-ink-soft">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1',
                          overdue && 'font-medium text-danger-ink',
                        )}
                      >
                        <CalendarDays className="size-3" aria-hidden />
                        {overdue && 'Past due: '}
                        {formatDate(isClosed ? d.closedAt : d.closeDate)}
                      </span>
                      <span title={meta.userName(d.ownerId)}>
                        <UserAvatar name={meta.userName(d.ownerId)} size="sm" />
                        <span className="sr-only">Owner: {meta.userName(d.ownerId)}</span>
                      </span>
                    </div>
                  </article>
                )
              })}
              {items.length === 0 && (
                <p className="px-1 py-4 text-center text-xs text-ink-soft">
                  No deals in this stage.
                </p>
              )}
              {all.length > items.length && (
                <p className="px-1 text-center text-xs text-ink-soft">
                  Latest {items.length} of {all.length}. Use the table for all.
                </p>
              )}
            </section>
          )
        })}
      </div>
      <CloseDealDialog target={closing} onClose={() => setClosing(null)} />
    </>
  )
}

const FILTERS = ['ownerId', 'stage']

export function OpportunitiesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const view = searchParams.get('view') === 'table' ? 'table' : 'board'
  const dealId = searchParams.get('deal')
  const state = useListState({ sortBy: 'closeDate' })
  const meta = useMeta()
  const can = useCan()
  const [adding, setAdding] = useState(false)
  const params = state.listParams(FILTERS)
  const boardParams = { ...params, page: 1, pageSize: 1000 }
  const query = useQuery({
    queryKey: ['deals', view, view === 'board' ? boardParams : params],
    queryFn: () => api.deals.list(view === 'board' ? boardParams : params),
  })

  const setParam = (key: string, value: string | null) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        if (key === 'view') next.delete('page')
        return next
      },
      { replace: true },
    )

  const columns: Column<DealRow>[] = [
    {
      key: 'name',
      header: 'Deal',
      sortable: true,
      fixed: true,
      render: (d) => (
        <span className="block min-w-48">
          <button
            onClick={(e) => {
              e.stopPropagation()
              setParam('deal', d.id)
            }}
            className="rounded-chip text-left font-medium hover:underline"
          >
            {d.name}
          </button>
          <span className="block text-sm text-ink-soft">{d.accountName}</span>
        </span>
      ),
    },
    {
      key: 'stage',
      header: 'Stage',
      sortable: true,
      render: (d) => <StatusBadge status={d.stage} />,
    },
    {
      key: 'amount',
      header: 'Value',
      sortable: true,
      align: 'right',
      render: (d) => formatMoney(d.amount),
    },
    {
      key: 'probability',
      header: 'Prob.',
      sortable: true,
      align: 'right',
      render: (d) => `${d.probability}%`,
    },
    {
      key: 'closeDate',
      header: 'Expected close',
      sortable: true,
      render: (d) => <span className="whitespace-nowrap">{formatDate(d.closeDate)}</span>,
    },
    {
      key: 'ownerId',
      header: 'Owner',
      render: (d) => <UserName name={meta.userName(d.ownerId)} />,
    },
    {
      key: 'nextAction',
      header: 'Next action',
      hiddenByDefault: true,
      render: (d) => d.nextAction,
    },
    { key: 'source', header: 'Source', hiddenByDefault: true, render: (d) => d.source },
  ]

  return (
    <>
      <PageHeader
        title="Opportunities"
        description="Your sales pipeline, from discovery to close."
        actions={
          <>
            <div
              role="group"
              aria-label="View"
              className="flex rounded-control border border-line bg-surface p-0.5"
            >
              <Button
                variant={view === 'board' ? 'primary' : 'ghost'}
                size="sm"
                aria-pressed={view === 'board'}
                onClick={() => setParam('view', null)}
              >
                <KanbanSquare aria-hidden />
                Board
              </Button>
              <Button
                variant={view === 'table' ? 'primary' : 'ghost'}
                size="sm"
                aria-pressed={view === 'table'}
                onClick={() => setParam('view', 'table')}
              >
                <Table2 aria-hidden />
                Table
              </Button>
            </div>
            {can('deals.manage') && (
              <Button variant="primary" onClick={() => setAdding(true)}>
                <Plus aria-hidden />
                Add deal
              </Button>
            )}
          </>
        }
      />
      <FilterBar
        state={state}
        searchLabel="Search deals"
        filters={[
          { key: 'ownerId', label: 'Owner', options: meta.sellerOptions },
          ...(view === 'table'
            ? [
                {
                  key: 'stage',
                  label: 'Stage',
                  options: DEAL_STAGES.map((s) => ({ value: s, label: s })),
                },
              ]
            : []),
        ]}
      />
      {view === 'board' ? (
        query.isLoading ? (
          <div className="flex gap-4 overflow-hidden">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-96 w-64 shrink-0 rounded-card" />
            ))}
          </div>
        ) : query.error ? (
          <Card>
            <ErrorState error={query.error} onRetry={query.refetch} />
          </Card>
        ) : (
          <Kanban deals={query.data?.data ?? []} onOpen={(id) => setParam('deal', id)} />
        )
      ) : (
        <Card>
          <DataTable
            caption="Deals"
            columns={columns}
            query={query}
            state={state}
            onRowClick={(d) => setParam('deal', d.id)}
            empty={
              <EmptyState
                icon={Handshake}
                title="No deals found"
                description="Convert a qualified lead, or add a deal directly."
              />
            }
          />
        </Card>
      )}
      <DealFormDrawer open={adding} onOpenChange={setAdding} />
      <DealPanel id={dealId} onClose={() => setParam('deal', null)} />
    </>
  )
}
