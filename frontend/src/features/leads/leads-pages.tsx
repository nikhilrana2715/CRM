import { useQuery } from '@tanstack/react-query'
import {
  ArrowRightLeft,
  Ban,
  CheckCircle2,
  Download,
  Mail,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Upload,
  UserPlus,
  UserRoundCog,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ActivityTimeline } from '@/components/shared/activity'
import { DataTable, FilterBar, type Column } from '@/components/shared/data-table'
import { DetailList, PageHeader } from '@/components/shared/page'
import { EmptyState, ErrorState, PageSkeleton, UserName } from '@/components/shared/states'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { Field, Textarea } from '@/components/ui/field'
import { Card, CardHeader } from '@/components/ui/primitives'
import { Select } from '@/components/ui/select'
import { ConvertLeadDialog, ImportLeadsDialog, LeadFormDrawer } from '@/features/leads/lead-forms'
import { api } from '@/lib/api'
import { useApiMutation, useCan, useListState, useMeta } from '@/lib/hooks'
import { cn, downloadCsv, formatDate, formatMoney, relativeDay } from '@/lib/utils'
import { LEAD_STATUSES, PRIORITIES, type Lead, type LeadStatus } from '@/types'

const FILTER_KEYS = ['status', 'source', 'priority', 'ownerId']

export function LeadsPage() {
  const state = useListState({ sortBy: 'createdAt', sortDir: 'desc' })
  const params = state.listParams(FILTER_KEYS)
  const meta = useMeta()
  const can = useCan()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  const [importing, setImporting] = useState(false)
  const query = useQuery({ queryKey: ['leads', params], queryFn: () => api.leads.list(params) })
  const manage = can('leads.manage')
  const toOpts = (items: readonly string[]) => items.map((v) => ({ value: v, label: v }))

  const columns: Column<Lead>[] = [
    {
      key: 'name',
      header: 'Lead',
      sortable: true,
      fixed: true,
      render: (l) => (
        <span className="block min-w-40">
          <Link
            to={`/leads/${l.id}`}
            onClick={(e) => e.stopPropagation()}
            className="rounded-chip font-medium text-ink hover:underline"
          >
            {l.name}
          </Link>
          <span className="block text-sm text-ink-soft">{l.company}</span>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (l) => <StatusBadge status={l.status} />,
    },
    {
      key: 'priority',
      header: 'Priority',
      sortable: true,
      render: (l) => <StatusBadge status={l.priority} />,
    },
    { key: 'source', header: 'Source', sortable: true, render: (l) => l.source },
    {
      key: 'estimatedValue',
      header: 'Est. value',
      sortable: true,
      align: 'right',
      render: (l) => formatMoney(l.estimatedValue),
    },
    {
      key: 'ownerId',
      header: 'Owner',
      render: (l) => <UserName name={meta.userName(l.ownerId)} />,
    },
    {
      key: 'nextFollowUp',
      header: 'Next follow-up',
      sortable: true,
      render: (l) =>
        l.nextFollowUp ? (
          <span
            className={cn(
              'whitespace-nowrap',
              new Date(l.nextFollowUp) < new Date() && 'font-medium text-danger-ink',
            )}
          >
            {relativeDay(l.nextFollowUp)}
          </span>
        ) : (
          '—'
        ),
    },
    { key: 'location', header: 'Location', hiddenByDefault: true, render: (l) => l.location },
    { key: 'industry', header: 'Industry', hiddenByDefault: true, render: (l) => l.industry },
    {
      key: 'phone',
      header: 'Phone',
      hiddenByDefault: true,
      render: (l) => <span className="whitespace-nowrap">{l.phone}</span>,
    },
    { key: 'email', header: 'Email', hiddenByDefault: true, render: (l) => l.email },
    {
      key: 'createdAt',
      header: 'Created',
      sortable: true,
      hiddenByDefault: true,
      render: (l) => <span className="whitespace-nowrap">{formatDate(l.createdAt)}</span>,
    },
  ]

  const exportCsv = async () => {
    const all = await api.leads.list({ ...params, page: 1, pageSize: 100000 })
    downloadCsv(
      'leads.csv',
      all.data.map((l) => ({
        Name: l.name,
        Company: l.company,
        Phone: l.phone,
        Email: l.email,
        Location: l.location,
        Industry: l.industry,
        Source: l.source,
        Requirement: l.requirement,
        'Estimated Value': l.estimatedValue,
        Owner: meta.userName(l.ownerId),
        Priority: l.priority,
        Status: l.status,
        Created: formatDate(l.createdAt),
      })),
    )
  }

  return (
    <>
      <PageHeader
        title="Leads"
        description="Potential customers, from first enquiry until they convert."
        actions={
          <>
            {manage && (
              <Button onClick={() => setImporting(true)}>
                <Upload aria-hidden />
                Import
              </Button>
            )}
            <Button onClick={exportCsv} disabled={!query.data?.meta.total}>
              <Download aria-hidden />
              Export
            </Button>
            {manage && (
              <Button variant="primary" onClick={() => setAdding(true)}>
                <Plus aria-hidden />
                Add lead
              </Button>
            )}
          </>
        }
      />
      <FilterBar
        state={state}
        searchLabel="Search leads"
        filters={[
          { key: 'status', label: 'Status', options: toOpts(LEAD_STATUSES) },
          { key: 'source', label: 'Source', options: toOpts(meta.master.leadSources) },
          { key: 'priority', label: 'Priority', options: toOpts(PRIORITIES) },
          { key: 'ownerId', label: 'Owner', options: meta.sellerOptions },
        ]}
      />
      <Card>
        <DataTable
          caption="Leads"
          columns={columns}
          query={query}
          state={state}
          rowHref={(l) => `/leads/${l.id}`}
          empty={
            state.hasFilters(FILTER_KEYS) ? (
              <EmptyState
                icon={UserPlus}
                title="No leads match these filters"
                description="Try a different search, or clear the filters to see all leads."
                action={
                  <Button onClick={() => state.clearFilters(FILTER_KEYS)}>Clear filters</Button>
                }
              />
            ) : (
              <EmptyState
                icon={UserPlus}
                title="No leads yet"
                description="Add your first lead, or import a list from a CSV file."
                action={
                  manage && (
                    <Button variant="primary" onClick={() => setAdding(true)}>
                      Add lead
                    </Button>
                  )
                }
              />
            )
          }
        />
      </Card>
      <LeadFormDrawer
        open={adding}
        onOpenChange={setAdding}
        onCreated={(l) => navigate(`/leads/${l.id}`)}
      />
      <ImportLeadsDialog open={importing} onOpenChange={setImporting} />
    </>
  )
}

const PATH: LeadStatus[] = ['New', 'Contacted', 'Qualified', 'Proposal', 'Converted']

function StatusPath({ status }: { status: LeadStatus }) {
  const lost = status === 'Lost'
  const current = PATH.indexOf(status)
  return (
    <ol aria-label="Lead progress" className="flex flex-wrap gap-1">
      {PATH.map((step, i) => {
        const done = !lost && i < current
        const here = !lost && i === current
        return (
          <li
            key={step}
            aria-current={here ? 'step' : undefined}
            className={cn(
              'flex-1 rounded-chip px-2 py-1 text-center text-xs font-medium whitespace-nowrap',
              here
                ? 'bg-primary text-on-primary'
                : done
                  ? 'bg-primary-tint text-primary-ink'
                  : 'bg-surface-muted text-ink-soft',
            )}
          >
            {done && <span className="sr-only">Done: </span>}
            {step}
          </li>
        )
      })}
    </ol>
  )
}

const NEXT: Partial<Record<LeadStatus, { status: LeadStatus; label: string }>> = {
  New: { status: 'Contacted', label: 'Mark contacted' },
  Contacted: { status: 'Qualified', label: 'Qualify' },
  Qualified: { status: 'Proposal', label: 'Mark proposal sent' },
}

export function LeadDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const meta = useMeta()
  const can = useCan()
  const query = useQuery({ queryKey: ['lead', id], queryFn: () => api.leads.get(id) })
  const [dialog, setDialog] = useState<
    'edit' | 'convert' | 'assign' | 'disqualify' | 'archive' | null
  >(null)
  const [owner, setOwner] = useState('')
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const close = () => setDialog(null)

  const setStatus = useApiMutation((input: Partial<Lead>) => api.leads.update(id, input), {
    success: 'Lead updated',
    onSuccess: close,
  })
  const assign = useApiMutation(() => api.leads.assign(id, owner), {
    success: 'Lead assigned',
    onSuccess: close,
  })
  const archive = useApiMutation(() => api.leads.archive(id), {
    success: 'Lead archived',
    onSuccess: () => navigate('/leads'),
  })

  const crumbs = [{ label: 'Leads', href: '/leads' }]
  if (query.isLoading) return <PageSkeleton />
  if (query.error || !query.data) {
    return (
      <>
        <PageHeader title="Lead" crumbs={crumbs} />
        <Card>
          <ErrorState error={query.error} onRetry={query.refetch} />
        </Card>
      </>
    )
  }

  const lead = query.data
  const manage = can('leads.manage')
  const closed = lead.status === 'Converted' || lead.status === 'Lost'
  const next = NEXT[lead.status]
  const canConvert = lead.status === 'Qualified' || lead.status === 'Proposal'

  return (
    <>
      <PageHeader
        title={lead.name}
        description={lead.company}
        crumbs={crumbs}
        meta={<StatusBadge status={lead.status} />}
        actions={
          manage &&
          !closed && (
            <>
              <Button onClick={() => setDialog('edit')}>
                <Pencil aria-hidden />
                Edit
              </Button>
              {can('leads.assign') && (
                <Button
                  onClick={() => {
                    setOwner(lead.ownerId)
                    setDialog('assign')
                  }}
                >
                  <UserRoundCog aria-hidden />
                  Assign
                </Button>
              )}
              {next && !canConvert && (
                <Button
                  variant="primary"
                  loading={setStatus.isPending}
                  onClick={() => setStatus.mutate({ status: next.status })}
                >
                  <CheckCircle2 aria-hidden />
                  {next.label}
                </Button>
              )}
              {canConvert && (
                <>
                  {next && (
                    <Button
                      loading={setStatus.isPending}
                      onClick={() => setStatus.mutate({ status: next.status })}
                    >
                      {next.label}
                    </Button>
                  )}
                  <Button variant="primary" onClick={() => setDialog('convert')}>
                    <ArrowRightLeft aria-hidden />
                    Convert
                  </Button>
                </>
              )}
            </>
          )
        }
      />

      <StatusPath status={lead.status} />

      {lead.status === 'Lost' && (
        <p
          role="status"
          className="rounded-control bg-danger-tint px-4 py-2 text-sm text-danger-ink"
        >
          Disqualified: {lead.disqualifyReason || 'No reason recorded'}
        </p>
      )}
      {lead.status === 'Converted' && (
        <p
          role="status"
          className="rounded-control bg-success-tint px-4 py-2 text-sm text-success-ink"
        >
          Converted.{' '}
          {lead.convertedAccountId && (
            <Link to={`/accounts/${lead.convertedAccountId}`} className="font-medium underline">
              Open account
            </Link>
          )}
          {lead.convertedOpportunityId && (
            <>
              {' · '}
              <Link
                to={`/opportunities?deal=${lead.convertedOpportunityId}`}
                className="font-medium underline"
              >
                Open deal
              </Link>
            </>
          )}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-1">
          <Card className="pb-4">
            <CardHeader title="Details" />
            <div className="px-6 pt-4">
              <DetailList
                items={[
                  {
                    label: 'Phone',
                    value: lead.phone && (
                      <a
                        href={`tel:${lead.phone}`}
                        className="inline-flex items-center gap-1 rounded-chip text-primary-ink hover:underline"
                      >
                        <Phone className="size-3" aria-hidden />
                        {lead.phone}
                      </a>
                    ),
                  },
                  {
                    label: 'Email',
                    wide: true,
                    value: lead.email && (
                      <a
                        href={`mailto:${lead.email}`}
                        className="inline-flex items-center gap-1 rounded-chip break-all text-primary-ink hover:underline"
                      >
                        <Mail className="size-3 shrink-0" aria-hidden />
                        {lead.email}
                      </a>
                    ),
                  },
                  { label: 'Owner', value: <UserName name={meta.userName(lead.ownerId)} /> },
                  { label: 'Priority', value: <StatusBadge status={lead.priority} /> },
                  {
                    label: 'Estimated value',
                    value: <span className="tnum">{formatMoney(lead.estimatedValue)}</span>,
                  },
                  { label: 'Source', value: lead.source },
                  { label: 'Industry', value: lead.industry },
                  { label: 'Location', value: lead.location },
                  { label: 'Created', value: formatDate(lead.createdAt) },
                  {
                    label: 'Next follow-up',
                    value: lead.nextFollowUp ? formatDate(lead.nextFollowUp) : '',
                  },
                ]}
              />
              {lead.requirement && (
                <div className="mt-4 border-t border-line pt-4">
                  <p className="text-sm text-ink-soft">Requirement</p>
                  <p className="text-base whitespace-pre-wrap">{lead.requirement}</p>
                </div>
              )}
            </div>
          </Card>
          {manage && lead.status !== 'Converted' && (
            <div className="flex flex-wrap gap-2">
              {lead.status !== 'Lost' && (
                <Button
                  onClick={() => {
                    setReason('')
                    setReasonError('')
                    setDialog('disqualify')
                  }}
                >
                  <Ban aria-hidden />
                  Disqualify
                </Button>
              )}
              <Button variant="ghost" onClick={() => setDialog('archive')}>
                <Trash2 aria-hidden />
                Archive
              </Button>
            </div>
          )}
        </div>
        <Card className="pb-4 lg:col-span-2">
          <CardHeader
            title="Activity"
            description="Calls, emails, meetings and notes on this lead."
          />
          <div className="px-6 pt-4">
            <ActivityTimeline type="lead" id={lead.id} name={`${lead.name} (${lead.company})`} />
          </div>
        </Card>
      </div>

      <LeadFormDrawer open={dialog === 'edit'} onOpenChange={close} lead={lead} />
      {canConvert && (
        <ConvertLeadDialog
          lead={lead}
          open={dialog === 'convert'}
          onOpenChange={close}
          onDone={close}
        />
      )}
      <Dialog
        open={dialog === 'assign'}
        onOpenChange={close}
        title="Assign lead"
        footer={
          <>
            <Button onClick={close}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!owner || owner === lead.ownerId}
              loading={assign.isPending}
              onClick={() => assign.mutate()}
            >
              Assign
            </Button>
          </>
        }
      >
        <Field label="New owner" htmlFor="assign-owner">
          <Select
            id="assign-owner"
            value={owner}
            onChange={setOwner}
            options={meta.sellerOptions}
          />
        </Field>
      </Dialog>
      <Dialog
        open={dialog === 'disqualify'}
        onOpenChange={close}
        title="Disqualify lead"
        description="Keeps the record, and marks it Lost with your reason."
        footer={
          <>
            <Button onClick={close}>Cancel</Button>
            <Button
              variant="danger"
              loading={setStatus.isPending}
              onClick={() => {
                if (!reason.trim()) return setReasonError('Enter a reason')
                setStatus.mutate({
                  status: 'Lost',
                  disqualifyReason: reason.trim(),
                  nextFollowUp: null,
                })
              }}
            >
              Disqualify
            </Button>
          </>
        }
      >
        <Field label="Reason" htmlFor="disqualify-reason" required error={reasonError}>
          <Textarea
            id="disqualify-reason"
            value={reason}
            aria-invalid={!!reasonError}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
      </Dialog>
      <ConfirmDialog
        open={dialog === 'archive'}
        onOpenChange={close}
        title="Archive this lead?"
        description={`${lead.name} will leave your lead lists and reports. The record stays in the database, and the action is written to the audit log.`}
        confirmLabel="Archive lead"
        danger
        loading={archive.isPending}
        onConfirm={() => archive.mutate()}
      />
    </>
  )
}
