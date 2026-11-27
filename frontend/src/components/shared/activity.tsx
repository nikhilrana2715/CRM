import { useQuery } from '@tanstack/react-query'
import {
  CalendarClock,
  CalendarPlus,
  Check,
  Mail,
  MessageSquare,
  Phone,
  StickyNote,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { z } from 'zod'
import { FormDrawer, type FieldDef } from '@/components/shared/form-drawer'
import { EmptyState, ErrorState } from '@/components/shared/states'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Skeleton, Tooltip } from '@/components/ui/primitives'
import type { Option } from '@/components/ui/select'
import { activityDisplayStatus, api } from '@/lib/api'
import { useApiMutation, useCan, useCurrentUser, useMeta } from '@/lib/hooks'
import { formatDateTime, toDateInput } from '@/lib/utils'
import {
  ACTIVITY_TYPES,
  PRIORITIES,
  type Activity,
  type ActivityType,
  type RelatedType,
} from '@/types'

export const ACTIVITY_ICONS: Record<ActivityType, LucideIcon> = {
  Call: Phone,
  Email: Mail,
  Meeting: Users,
  Task: CalendarClock,
  Note: StickyNote,
}

const toOptions = (items: readonly string[]): Option[] => items.map((v) => ({ value: v, label: v }))

const schema = z.object({
  type: z.enum(ACTIVITY_TYPES, { error: 'Choose a type' }),
  subject: z.string().trim().min(1, 'Enter a subject'),
  dueAt: z.string().min(1, 'Choose a date and time'),
  priority: z.enum(PRIORITIES),
  details: z.string().optional(),
  ownerId: z.string().min(1, 'Choose an owner'),
  relatedType: z.string().min(1, 'Choose a record type'),
  relatedId: z.string().min(1, 'Choose a record'),
})

function useRelatedOptions(type: string, enabled: boolean) {
  const can = useCan()
  const query = useQuery({
    queryKey: ['related-options', type],
    enabled: enabled && !!type,
    queryFn: async (): Promise<Option[]> => {
      if (type === 'lead') {
        const rows = await api.leads.list({ pageSize: 500, sortBy: 'name' })
        return rows.data.map((l) => ({ value: l.id, label: `${l.name} (${l.company})` }))
      }
      if (type === 'account') return api.accounts.options()
      if (type === 'contact') return api.contacts.options()
      const rows = await api.deals.list({ pageSize: 500, sortBy: 'name' })
      return rows.data.map((d) => ({ value: d.id, label: d.name }))
    },
  })
  const types: Option[] = [
    ...(can('leads.view') ? [{ value: 'lead', label: 'Lead' }] : []),
    ...(can('accounts.view') ? [{ value: 'account', label: 'Account' }] : []),
    ...(can('contacts.view') ? [{ value: 'contact', label: 'Contact' }] : []),
    ...(can('deals.view') ? [{ value: 'opportunity', label: 'Opportunity' }] : []),
  ]
  return { options: query.data ?? [], types }
}

/** Log or schedule an activity. Pass `related` from a record page, or let the user choose one. */
export function ActivityFormDrawer({
  open,
  onOpenChange,
  related,
  presetType,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  related?: { type: RelatedType; id: string; name: string }
  presetType?: ActivityType
}) {
  const meta = useMeta()
  const { data: me } = useCurrentUser()
  const [relatedType, setRelatedType] = useState('')
  const related0 = useRelatedOptions(relatedType, open && !related)
  const create = useApiMutation(api.activities.create, { success: 'Activity saved' })
  const tomorrow = `${toDateInput(new Date(Date.now() + 86_400_000).toISOString())}T10:00`

  const fields = (values: Record<string, string>): FieldDef[] => [
    {
      name: 'type',
      label: 'Type',
      type: 'select',
      required: true,
      half: true,
      options: toOptions(ACTIVITY_TYPES),
    },
    {
      name: 'priority',
      label: 'Priority',
      type: 'select',
      half: true,
      options: toOptions(PRIORITIES),
    },
    {
      name: 'subject',
      label: 'Subject',
      required: true,
      placeholder: 'e.g. Pricing call with the purchase head',
    },
    {
      name: 'dueAt',
      label: values.type === 'Note' ? 'Date' : 'Due date and time',
      type: 'datetime-local',
      required: true,
      half: true,
    },
    {
      name: 'ownerId',
      label: 'Assigned to',
      type: 'select',
      required: true,
      half: true,
      options: meta.users
        .filter((u) => u.status === 'Active')
        .map((u) => ({ value: u.id, label: u.name })),
    },
    {
      name: 'relatedType',
      label: 'Related to',
      type: 'select',
      required: true,
      half: true,
      options: related0.types,
      hidden: !!related,
    },
    {
      name: 'relatedId',
      label: 'Record',
      type: 'select',
      required: true,
      half: true,
      options: related0.options,
      placeholder: values.relatedType ? 'Select record' : 'Choose a type first',
      hidden: !!related,
    },
    { name: 'details', label: 'Details', type: 'textarea' },
  ]

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={presetType === 'Note' ? 'Add note' : 'Schedule activity'}
      description={related ? `Linked to ${related.name}` : undefined}
      schema={schema}
      watchField={
        related ? undefined : { name: 'relatedType', clear: 'relatedId', onChange: setRelatedType }
      }
      defaults={{
        type: presetType ?? 'Call',
        priority: 'Medium',
        subject: '',
        dueAt: tomorrow,
        details: '',
        ownerId: me?.id ?? '',
        relatedType: related?.type ?? '',
        relatedId: related?.id ?? '',
      }}
      fields={fields as never}
      submitLabel="Save activity"
      onSubmit={(v) => {
        const relatedName =
          related?.name ?? related0.options.find((o) => o.value === v.relatedId)?.label ?? ''
        return create.mutateAsync({
          type: v.type,
          subject: v.subject,
          details: v.details ?? '',
          dueAt: new Date(v.dueAt).toISOString(),
          priority: v.priority,
          ownerId: v.ownerId,
          relatedType: v.relatedType as RelatedType,
          relatedId: v.relatedId,
          relatedName,
        })
      }}
    />
  )
}

export function ActivityRowActions({ activity }: { activity: Activity }) {
  const can = useCan()
  const setStatus = useApiMutation(
    ({ id, status }: { id: string; status: Activity['status'] }) =>
      api.activities.setStatus(id, status),
    { success: 'Activity updated' },
  )
  if (activity.status !== 'Pending' || !can('activities.manage')) return null
  return (
    <span className="inline-flex gap-1">
      <Tooltip content="Mark completed">
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={`Mark ${activity.subject} completed`}
          onClick={(e) => {
            e.stopPropagation()
            setStatus.mutate({ id: activity.id, status: 'Completed' })
          }}
        >
          <Check aria-hidden />
        </Button>
      </Tooltip>
      <Tooltip content="Cancel">
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={`Cancel ${activity.subject}`}
          onClick={(e) => {
            e.stopPropagation()
            setStatus.mutate({ id: activity.id, status: 'Cancelled' })
          }}
        >
          <X aria-hidden />
        </Button>
      </Tooltip>
    </span>
  )
}

/** Activity timeline for one record, newest first. */
export function ActivityTimeline({
  type,
  id,
  name,
}: {
  type: RelatedType
  id: string
  name: string
}) {
  const can = useCan()
  const meta = useMeta()
  const [form, setForm] = useState<ActivityType | null>(null)
  const query = useQuery({
    queryKey: ['activities', 'record', type, id],
    queryFn: () => api.activities.forRecord(type, id),
  })

  return (
    <div className="flex flex-col gap-4">
      {can('activities.manage') && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setForm('Call')}>
            <CalendarPlus aria-hidden />
            Schedule follow-up
          </Button>
          <Button size="sm" onClick={() => setForm('Note')}>
            <MessageSquare aria-hidden />
            Add note
          </Button>
        </div>
      )}
      {query.isLoading && <Skeleton className="h-32" />}
      {query.error ? <ErrorState error={query.error} onRetry={query.refetch} /> : null}
      {query.data?.length === 0 && (
        <EmptyState
          icon={CalendarClock}
          title="No activity yet"
          description="Log the first call, email or note so that the next person has the full story."
        />
      )}
      <ol className="flex flex-col">
        {query.data?.map((a) => {
          const Icon = ACTIVITY_ICONS[a.type]
          return (
            <li key={a.id} className="relative flex gap-3 pb-4 last:pb-0">
              <span aria-hidden className="absolute top-8 bottom-0 left-4 w-px bg-line" />
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink-soft">
                <Icon className="size-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-base font-medium text-ink">{a.subject}</p>
                  <span className="flex items-center gap-1">
                    <ActivityRowActions activity={a} />
                    <StatusBadge status={activityDisplayStatus(a)} />
                  </span>
                </div>
                {a.details && (
                  <p className="mt-1 text-sm whitespace-pre-wrap text-ink-soft">{a.details}</p>
                )}
                <p className="mt-1 text-xs text-ink-soft">
                  {a.type} · {formatDateTime(a.dueAt)} · {meta.userName(a.ownerId)}
                </p>
              </div>
            </li>
          )
        })}
      </ol>
      <ActivityFormDrawer
        open={!!form}
        onOpenChange={() => setForm(null)}
        related={{ type, id, name }}
        presetType={form ?? undefined}
      />
    </div>
  )
}
