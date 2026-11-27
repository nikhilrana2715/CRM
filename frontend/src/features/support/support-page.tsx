import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, Headset, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { DataTable, FilterBar, type Column } from '@/components/shared/data-table'
import { FormDrawer, type FieldDef } from '@/components/shared/form-drawer'
import { DetailList, PageHeader } from '@/components/shared/page'
import { EmptyState, ErrorState, UserName } from '@/components/shared/states'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Drawer } from '@/components/ui/dialog'
import { Field, Textarea } from '@/components/ui/field'
import { Badge, Card, Skeleton } from '@/components/ui/primitives'
import { Select } from '@/components/ui/select'
import { api } from '@/lib/api'
import { useApiMutation, useCan, useCurrentUser, useListState, useMeta } from '@/lib/hooks'
import { daysFromNow, formatDate, formatDateTime, toDateInput } from '@/lib/utils'
import { PRIORITIES, TICKET_STATUSES, type Ticket, type TicketStatus } from '@/types'

type Row = Ticket & { accountName: string }

const FILTERS = ['status', 'priority', 'category', 'assigneeId']

/** SLA is met when a ticket was resolved by its due date. Open tickets past due have breached. */
function SlaBadge({ ticket }: { ticket: Ticket }) {
  const due = new Date(ticket.dueAt).getTime()
  if (ticket.resolvedAt) {
    return new Date(ticket.resolvedAt).getTime() <= due ? (
      <Badge tone="success">
        <CheckCircle2 aria-hidden />
        Met
      </Badge>
    ) : (
      <Badge tone="warning">
        <AlertTriangle aria-hidden />
        Resolved late
      </Badge>
    )
  }
  if (ticket.status === 'Closed') return <Badge>Closed</Badge>
  return due < Date.now() ? (
    <Badge tone="danger">
      <AlertTriangle aria-hidden />
      Breached
    </Badge>
  ) : (
    <Badge tone="teal">On track</Badge>
  )
}

const ticketSchema = z.object({
  subject: z.string().trim().min(1, 'Enter a subject'),
  accountId: z.string().min(1, 'Choose an account'),
  contactId: z.string().optional(),
  category: z.string().min(1, 'Choose a category'),
  priority: z.enum(PRIORITIES),
  assigneeId: z.string().min(1, 'Choose an assignee'),
  dueAt: z.string().min(1, 'Choose a due date'),
  description: z.string().trim().min(1, 'Describe the issue'),
})

function TicketFormDrawer({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const meta = useMeta()
  const { data: me } = useCurrentUser()
  const [accountId, setAccountId] = useState('')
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
  const create = useApiMutation(api.tickets.create, {
    success: (t) => `Ticket ${t.number} created`,
  })
  const fields: FieldDef[] = [
    { name: 'subject', label: 'Subject', required: true },
    {
      name: 'accountId',
      label: 'Customer',
      type: 'select',
      required: true,
      half: true,
      options: accounts,
    },
    {
      name: 'contactId',
      label: 'Contact',
      type: 'select',
      half: true,
      options: contacts,
      placeholder: accountId ? 'Select contact' : 'Choose a customer first',
    },
    {
      name: 'category',
      label: 'Issue category',
      type: 'select',
      required: true,
      half: true,
      options: meta.master.ticketCategories.map((v) => ({ value: v, label: v })),
    },
    {
      name: 'priority',
      label: 'Priority',
      type: 'select',
      half: true,
      options: PRIORITIES.map((v) => ({ value: v, label: v })),
    },
    {
      name: 'assigneeId',
      label: 'Assignee',
      type: 'select',
      required: true,
      half: true,
      options: meta.supportOptions,
    },
    { name: 'dueAt', label: 'Due date', type: 'date', required: true, half: true },
    { name: 'description', label: 'Description', type: 'textarea', required: true },
  ]
  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="New ticket"
      schema={ticketSchema}
      fields={fields}
      submitLabel="Create ticket"
      watchField={{ name: 'accountId', clear: 'contactId', onChange: setAccountId }}
      defaults={{
        subject: '',
        accountId: '',
        contactId: '',
        category: '',
        priority: 'Medium',
        assigneeId: me?.role === 'support_executive' ? me.id : '',
        dueAt: toDateInput(daysFromNow(3)),
        description: '',
      }}
      onSubmit={(v) =>
        create.mutateAsync({
          ...v,
          contactId: v.contactId || null,
          dueAt: new Date(v.dueAt).toISOString(),
        })
      }
    />
  )
}

function TicketPanel({ id, onClose }: { id: string | null; onClose: () => void }) {
  const meta = useMeta()
  const can = useCan()
  const query = useQuery({
    queryKey: ['ticket', id],
    queryFn: () => api.tickets.get(id!),
    enabled: !!id,
  })
  const ticket = query.data?.ticket
  const [reply, setReply] = useState('')
  const [resolution, setResolution] = useState('')
  const [resolutionError, setResolutionError] = useState('')

  useEffect(() => {
    setResolution(ticket?.resolution ?? '')
    setResolutionError('')
    setReply('')
  }, [ticket?.id, ticket?.resolution])

  const update = useApiMutation((input: Partial<Ticket>) => api.tickets.update(id!, input), {
    success: 'Ticket updated',
  })
  const respond = useApiMutation((message: string) => api.tickets.respond(id!, message), {
    success: 'Response added',
    onSuccess: () => setReply(''),
  })
  const manage = can('tickets.manage')

  const changeStatus = (status: TicketStatus) => {
    if ((status === 'Resolved' || status === 'Closed') && !resolution.trim()) {
      setResolutionError('Add resolution notes before you resolve this ticket')
      return
    }
    update.mutate({ status, resolution })
  }

  return (
    <Drawer
      open={!!id}
      onOpenChange={(o) => !o && onClose()}
      title={ticket ? `${ticket.number}: ${ticket.subject}` : 'Ticket'}
      description={query.data?.account?.name}
    >
      {query.isLoading && <Skeleton className="h-64" />}
      {query.error ? <ErrorState error={query.error} onRetry={query.refetch} /> : null}
      {ticket && (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={ticket.status} />
            <StatusBadge status={ticket.priority} />
            <SlaBadge ticket={ticket} />
          </div>
          {manage && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Status" htmlFor="ticket-status">
                <Select
                  id="ticket-status"
                  value={ticket.status}
                  onChange={(v) => changeStatus(v as TicketStatus)}
                  options={TICKET_STATUSES.map((s) => ({ value: s, label: s }))}
                />
              </Field>
              <Field label="Assignee" htmlFor="ticket-assignee">
                <Select
                  id="ticket-assignee"
                  value={ticket.assigneeId}
                  onChange={(assigneeId) => update.mutate({ assigneeId })}
                  options={meta.supportOptions}
                />
              </Field>
            </div>
          )}
          <DetailList
            items={[
              {
                label: 'Customer',
                value: query.data?.account && (
                  <Link
                    to={`/accounts/${query.data.account.id}`}
                    className="rounded-chip text-primary-ink hover:underline"
                  >
                    {query.data.account.name}
                  </Link>
                ),
              },
              { label: 'Category', value: ticket.category },
              { label: 'Assignee', value: <UserName name={meta.userName(ticket.assigneeId)} /> },
              { label: 'Due', value: formatDate(ticket.dueAt) },
              { label: 'Created', value: formatDate(ticket.createdAt) },
              { label: 'Resolved', value: ticket.resolvedAt ? formatDate(ticket.resolvedAt) : '' },
            ]}
          />
          <div>
            <p className="text-sm text-ink-soft">Description</p>
            <p className="whitespace-pre-wrap">{ticket.description}</p>
          </div>
          {manage ? (
            <Field label="Resolution notes" htmlFor="ticket-resolution" error={resolutionError}>
              <Textarea
                id="ticket-resolution"
                value={resolution}
                aria-invalid={!!resolutionError}
                onChange={(e) => {
                  setResolution(e.target.value)
                  setResolutionError('')
                }}
                onBlur={() => {
                  if (resolution !== ticket.resolution && resolution.trim())
                    update.mutate({ resolution })
                }}
              />
            </Field>
          ) : (
            ticket.resolution && (
              <div>
                <p className="text-sm text-ink-soft">Resolution notes</p>
                <p className="whitespace-pre-wrap">{ticket.resolution}</p>
              </div>
            )
          )}
          <section>
            <h3 className="mb-2 text-base font-semibold">Response history</h3>
            {ticket.responses.length === 0 && (
              <p className="mb-2 text-sm text-ink-soft">No responses yet.</p>
            )}
            <ol className="mb-4 flex flex-col gap-2">
              {ticket.responses.map((r) => (
                <li key={r.id} className="rounded-control bg-surface-muted px-3 py-2">
                  <p className="whitespace-pre-wrap">{r.message}</p>
                  <p className="mt-1 text-xs text-ink-soft">
                    {meta.userName(r.byUserId)} · {formatDateTime(r.at)}
                  </p>
                </li>
              ))}
            </ol>
            {manage && (
              <div className="flex flex-col gap-2">
                <Field label="Add a response" htmlFor="ticket-reply">
                  <Textarea
                    id="ticket-reply"
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                  />
                </Field>
                <div className="flex justify-end">
                  <Button
                    disabled={!reply.trim()}
                    loading={respond.isPending}
                    onClick={() => respond.mutate(reply.trim())}
                  >
                    Add response
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </Drawer>
  )
}

export function SupportPage() {
  const state = useListState({ sortBy: 'createdAt', sortDir: 'desc' })
  const [searchParams, setSearchParams] = useSearchParams()
  const ticketId = searchParams.get('ticket')
  const meta = useMeta()
  const can = useCan()
  const [adding, setAdding] = useState(false)
  const params = state.listParams(FILTERS)
  const query = useQuery({ queryKey: ['tickets', params], queryFn: () => api.tickets.list(params) })

  const openTicket = (id: string | null) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (id) next.set('ticket', id)
        else next.delete('ticket')
        return next
      },
      { replace: true },
    )

  const columns: Column<Row>[] = [
    {
      key: 'number',
      header: 'Ticket',
      sortable: true,
      fixed: true,
      render: (t) => (
        <span className="block min-w-56">
          <button
            onClick={(e) => {
              e.stopPropagation()
              openTicket(t.id)
            }}
            className="rounded-chip text-left font-medium hover:underline"
          >
            {t.number}: {t.subject}
          </button>
          <span className="block text-sm text-ink-soft">{t.accountName}</span>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (t) => <StatusBadge status={t.status} />,
    },
    {
      key: 'priority',
      header: 'Priority',
      sortable: true,
      render: (t) => <StatusBadge status={t.priority} />,
    },
    { key: 'sla', header: 'SLA', render: (t) => <SlaBadge ticket={t} /> },
    { key: 'category', header: 'Category', sortable: true, render: (t) => t.category },
    {
      key: 'assigneeId',
      header: 'Assignee',
      render: (t) => <UserName name={meta.userName(t.assigneeId)} />,
    },
    {
      key: 'dueAt',
      header: 'Due',
      sortable: true,
      render: (t) => <span className="whitespace-nowrap">{formatDate(t.dueAt)}</span>,
    },
  ]

  return (
    <>
      <PageHeader
        title="Support"
        description="Customer issues, from report to resolution."
        actions={
          can('tickets.manage') && (
            <Button variant="primary" onClick={() => setAdding(true)}>
              <Plus aria-hidden />
              New ticket
            </Button>
          )
        }
      />
      <FilterBar
        state={state}
        searchLabel="Search tickets"
        filters={[
          {
            key: 'status',
            label: 'Status',
            options: TICKET_STATUSES.map((v) => ({ value: v, label: v })),
          },
          {
            key: 'priority',
            label: 'Priority',
            options: PRIORITIES.map((v) => ({ value: v, label: v })),
          },
          {
            key: 'category',
            label: 'Category',
            options: meta.master.ticketCategories.map((v) => ({ value: v, label: v })),
          },
          { key: 'assigneeId', label: 'Assignee', options: meta.supportOptions },
        ]}
      />
      <Card>
        <DataTable
          caption="Support tickets"
          columns={columns}
          query={query}
          state={state}
          onRowClick={(t) => openTicket(t.id)}
          empty={
            <EmptyState
              icon={Headset}
              title="No tickets found"
              description="Nothing matches right now. New customer issues will appear here."
            />
          }
        />
      </Card>
      <TicketFormDrawer open={adding} onOpenChange={setAdding} />
      <TicketPanel id={ticketId} onClose={() => openTicket(null)} />
    </>
  )
}
