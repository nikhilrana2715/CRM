import { useQuery } from '@tanstack/react-query'
import { Check, History, Minus, Plus, RotateCcw, ShieldCheck, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { z } from 'zod'
import { DataTable, FilterBar, type Column } from '@/components/shared/data-table'
import { FormDrawer, type FieldDef } from '@/components/shared/form-drawer'
import { PageHeader } from '@/components/shared/page'
import { EmptyState, UserName } from '@/components/shared/states'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/field'
import { Card, CardHeader, Tabs } from '@/components/ui/primitives'
import { Select } from '@/components/ui/select'
import { api } from '@/lib/api'
import { useApiMutation, useCurrentUser, useListState, useMeta } from '@/lib/hooks'
import { PERMISSION_GROUPS, ROLE_LABELS, ROLE_PERMISSIONS } from '@/lib/permissions'
import { formatDateTime } from '@/lib/utils'
import type { MasterData, RoleKey, User } from '@/types'

const ROLES = Object.keys(ROLE_LABELS) as RoleKey[]
const roleOptions = ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }))

const userSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name'),
  email: z.string().trim().email('Enter a valid email'),
  title: z.string().optional(),
  role: z.enum(ROLES as [RoleKey, ...RoleKey[]], { error: 'Choose a role' }),
  teamId: z.string().optional(),
  monthlyTarget: z.coerce.number({ error: 'Enter an amount' }).min(0, 'Cannot be negative'),
})

function UsersTab() {
  const meta = useMeta()
  const { data: me } = useCurrentUser()
  const [adding, setAdding] = useState(false)
  const [q, setQ] = useState('')
  const create = useApiMutation(api.admin.createUser, {
    success: 'User added. They can sign in once the backend sends an invite.',
  })
  const update = useApiMutation(
    ({ id, input }: { id: string; input: { role?: RoleKey; status?: User['status'] } }) =>
      api.admin.updateUser(id, input),
    { success: 'User updated' },
  )
  const [deactivating, setDeactivating] = useState<User | null>(null)
  const users = meta.users.filter((u) =>
    `${u.name} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase()),
  )
  const teamName = (id: string | null) => meta.teams.find((t) => t.id === id)?.name ?? '—'
  const fields: FieldDef[] = [
    { name: 'name', label: 'Name', required: true, half: true },
    { name: 'email', label: 'Work email', type: 'email', required: true, half: true },
    { name: 'title', label: 'Job title', half: true },
    {
      name: 'role',
      label: 'Role',
      type: 'select',
      required: true,
      half: true,
      options: roleOptions,
    },
    {
      name: 'teamId',
      label: 'Team',
      type: 'select',
      half: true,
      options: meta.teams.map((t) => ({ value: t.id, label: t.name })),
    },
    {
      name: 'monthlyTarget',
      label: 'Monthly sales target (₹)',
      type: 'number',
      half: true,
      hint: 'Leave at 0 for non-sales roles.',
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Input
          type="search"
          aria-label="Search users"
          placeholder="Search users"
          className="w-full sm:w-64"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Button variant="primary" onClick={() => setAdding(true)}>
          <Plus aria-hidden />
          Add user
        </Button>
      </div>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-base">
            <caption className="sr-only">Users</caption>
            <thead>
              <tr className="border-b border-line text-sm text-ink-soft">
                <th scope="col" className="px-4 py-2 font-medium">
                  User
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Team
                </th>
                <th scope="col" className="w-56 px-4 py-2 font-medium">
                  Role
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Status
                </th>
                <th scope="col" className="px-4 py-2 text-right font-medium">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const self = u.id === me?.id
                return (
                  <tr key={u.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-2">
                      <UserName name={u.name} />
                      <span className="block pl-8 text-xs text-ink-soft">{u.email}</span>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">{teamName(u.teamId)}</td>
                    <td className="px-4 py-2">
                      <Select
                        size="sm"
                        label={`Role for ${u.name}`}
                        value={u.role}
                        disabled={self}
                        options={roleOptions}
                        onChange={(role) =>
                          update.mutate({ id: u.id, input: { role: role as RoleKey } })
                        }
                      />
                    </td>
                    <td className="px-4 py-2">
                      <StatusBadge status={u.status} />
                    </td>
                    <td className="px-4 py-2 text-right">
                      {!self && (
                        <Button
                          size="sm"
                          onClick={() =>
                            u.status === 'Active'
                              ? setDeactivating(u)
                              : update.mutate({ id: u.id, input: { status: 'Active' } })
                          }
                        >
                          {u.status === 'Active' ? 'Deactivate' : 'Activate'}
                        </Button>
                      )}
                      {self && <span className="text-xs text-ink-soft">This is you</span>}
                    </td>
                  </tr>
                )
              })}
              {!users.length && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-sm text-ink-soft">
                    No users match “{q}”.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
      <FormDrawer
        open={adding}
        onOpenChange={setAdding}
        title="Add user"
        schema={userSchema}
        fields={fields}
        submitLabel="Add user"
        defaults={{ name: '', email: '', title: '', role: '', teamId: '', monthlyTarget: 0 }}
        onSubmit={(v) =>
          create.mutateAsync({
            ...v,
            title: v.title ?? '',
            teamId: v.teamId || null,
            status: 'Active',
          })
        }
      />
      <ConfirmDialog
        open={!!deactivating}
        onOpenChange={() => setDeactivating(null)}
        title={`Deactivate ${deactivating?.name}?`}
        description="They will no longer be able to sign in. Their records keep their current owner until you reassign them."
        confirmLabel="Deactivate"
        danger
        loading={update.isPending}
        onConfirm={() => {
          if (deactivating) update.mutate({ id: deactivating.id, input: { status: 'Inactive' } })
          setDeactivating(null)
        }}
      />
    </div>
  )
}

function RolesTab() {
  return (
    <Card>
      <CardHeader
        title="Role permissions"
        description="What each role can do. Permissions are enforced on the API, not just the menu."
      />
      <div className="overflow-x-auto p-2 pt-4">
        <table className="w-full min-w-[800px] text-left text-sm">
          <caption className="sr-only">Role and permission matrix</caption>
          <thead>
            <tr className="border-b border-line text-ink-soft">
              <th scope="col" className="px-4 py-2 font-medium">
                Permission
              </th>
              {ROLES.map((r) => (
                <th key={r} scope="col" className="px-2 py-2 text-center font-medium">
                  {ROLE_LABELS[r]}
                </th>
              ))}
            </tr>
          </thead>
          {PERMISSION_GROUPS.map((group) => (
            <tbody key={group.label}>
              <tr className="bg-surface-muted">
                <th
                  colSpan={ROLES.length + 1}
                  scope="colgroup"
                  className="px-4 py-1 text-xs font-semibold text-ink-soft"
                >
                  {group.label}
                </th>
              </tr>
              {group.items.map((item) => (
                <tr key={item.key} className="border-b border-line last:border-0">
                  <th scope="row" className="px-4 py-2 font-normal text-ink">
                    {item.label}
                  </th>
                  {ROLES.map((r) => {
                    const allowed = ROLE_PERMISSIONS[r].includes(item.key)
                    return (
                      <td key={r} className="px-2 py-2 text-center">
                        {allowed ? (
                          <Check className="mx-auto size-4 text-success-ink" aria-label="Allowed" />
                        ) : (
                          <Minus
                            className="mx-auto size-4 text-ink-soft/60"
                            aria-label="Not allowed"
                          />
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </Card>
  )
}

export function UsersPage() {
  const [tab, setTab] = useState('users')
  return (
    <>
      <PageHeader
        title="Users & Roles"
        description="Manage who can sign in and what they can do."
      />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'users', label: 'Users', content: <UsersTab /> },
          { value: 'roles', label: 'Roles & permissions', content: <RolesTab /> },
        ]}
      />
    </>
  )
}

export function AuditLogPage() {
  const state = useListState({ sortBy: 'at', sortDir: 'desc', pageSize: 25 })
  const params = state.listParams([])
  const query = useQuery({
    queryKey: ['audit', params],
    queryFn: () => api.admin.auditLogs(params),
  })
  type Row = Awaited<ReturnType<typeof api.admin.auditLogs>>['data'][number]
  const columns: Column<Row>[] = [
    {
      key: 'at',
      header: 'When',
      sortable: true,
      fixed: true,
      render: (l) => <span className="tnum whitespace-nowrap">{formatDateTime(l.at)}</span>,
    },
    {
      key: 'userName',
      header: 'User',
      sortable: true,
      render: (l) => <UserName name={l.userName} />,
    },
    { key: 'action', header: 'Action', sortable: true, render: (l) => l.action },
    { key: 'entityType', header: 'Record type', sortable: true, render: (l) => l.entityType },
    { key: 'entityName', header: 'Record', render: (l) => l.entityName },
  ]
  return (
    <>
      <PageHeader title="Audit Log" description="Who changed what, and when." />
      <FilterBar state={state} filters={[]} searchLabel="Search the log" />
      <Card>
        <DataTable
          caption="Audit log"
          columns={columns}
          query={query}
          state={state}
          empty={
            <EmptyState
              icon={History}
              title="No entries yet"
              description="Actions such as creating a lead or moving a deal are recorded here."
            />
          }
        />
      </Card>
    </>
  )
}

const orgSchema = z.object({
  name: z.string().trim().min(1, 'Enter the organization name'),
  timezone: z.string().min(1),
  currency: z.string().min(1),
  fiscalYearStart: z.string().min(1),
})

function OrganizationCard() {
  const meta = useMeta()
  const [form, setForm] = useState({ name: '', timezone: '', currency: '', fiscalYearStart: '' })
  const [error, setError] = useState('')
  const save = useApiMutation(api.admin.updateOrg, { success: 'Settings saved' })
  useEffect(() => {
    if (meta.org) setForm(meta.org)
  }, [meta.org])
  const opt = (values: string[]) => values.map((v) => ({ value: v, label: v }))
  return (
    <Card className="flex flex-col gap-4 p-6">
      <div>
        <h2 className="text-md font-semibold">Organization</h2>
        <p className="text-sm text-ink-soft">Used across reports and date displays.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Organization name"
          htmlFor="org-name"
          required
          error={error}
          className="sm:col-span-2"
        >
          <Input
            id="org-name"
            value={form.name}
            aria-invalid={!!error}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </Field>
        <Field label="Timezone" htmlFor="org-tz">
          <Select
            id="org-tz"
            value={form.timezone}
            onChange={(timezone) => setForm({ ...form, timezone })}
            options={opt([
              'Asia/Kolkata',
              'Asia/Dubai',
              'Asia/Singapore',
              'Europe/London',
              'America/New_York',
            ])}
          />
        </Field>
        <Field label="Currency" htmlFor="org-currency" hint="Screens show ₹ for now.">
          <Select
            id="org-currency"
            value={form.currency}
            onChange={(currency) => setForm({ ...form, currency })}
            options={opt(['INR'])}
          />
        </Field>
        <Field label="Fiscal year starts in" htmlFor="org-fy">
          <Select
            id="org-fy"
            value={form.fiscalYearStart}
            onChange={(fiscalYearStart) => setForm({ ...form, fiscalYearStart })}
            options={opt(['January', 'April', 'July', 'October'])}
          />
        </Field>
      </div>
      <div className="flex justify-end">
        <Button
          variant="primary"
          loading={save.isPending}
          onClick={() => {
            const result = orgSchema.safeParse(form)
            setError(result.success ? '' : (result.error.issues[0]?.message ?? 'Check this field'))
            if (result.success) save.mutate(result.data)
          }}
        >
          Save changes
        </Button>
      </div>
    </Card>
  )
}

function MasterList({
  title,
  description,
  listKey,
}: {
  title: string
  description: string
  listKey: keyof MasterData
}) {
  const meta = useMeta()
  const values = meta.master[listKey]
  const [next, setNext] = useState('')
  const [error, setError] = useState('')
  const save = useApiMutation((items: string[]) => api.admin.updateMaster(listKey, items), {
    success: `${title} updated`,
  })
  const add = () => {
    const value = next.trim()
    if (!value) return setError('Enter a value')
    if (values.some((v) => v.toLowerCase() === value.toLowerCase()))
      return setError('This value already exists')
    setError('')
    setNext('')
    save.mutate([...values, value])
  }
  return (
    <Card className="flex flex-col gap-2 p-6">
      <h2 className="text-md font-semibold">{title}</h2>
      <p className="text-sm text-ink-soft">{description}</p>
      <ul className="my-2 flex flex-wrap gap-1">
        {values.map((v) => (
          <li
            key={v}
            className="flex items-center gap-1 rounded-chip bg-surface-muted py-1 pr-1 pl-2 text-sm"
          >
            {v}
            <button
              aria-label={`Remove ${v}`}
              className="rounded-chip p-0.5 text-ink-soft hover:bg-line hover:text-ink"
              onClick={() => save.mutate(values.filter((x) => x !== v))}
            >
              <X className="size-3" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <form
        className="flex items-start gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <Field
          label={`Add to ${title.toLowerCase()}`}
          htmlFor={`add-${listKey}`}
          error={error}
          className="flex-1 [&>label]:sr-only"
        >
          <Input
            id={`add-${listKey}`}
            placeholder="New value"
            value={next}
            aria-invalid={!!error}
            onChange={(e) => setNext(e.target.value)}
          />
        </Field>
        <Button type="submit">Add</Button>
      </form>
    </Card>
  )
}

export function SettingsPage() {
  const [tab, setTab] = useState('org')
  const [confirmReset, setConfirmReset] = useState(false)
  const reset = useApiMutation(api.admin.resetDemo, {
    success: 'Demo data reset',
    onSuccess: () => setConfirmReset(false),
  })
  return (
    <>
      <PageHeader title="Settings" description="Organization details, master data and pipeline." />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          {
            value: 'org',
            label: 'Organization',
            content: (
              <div className="flex flex-col gap-6">
                <OrganizationCard />
                <Card className="flex flex-wrap items-center justify-between gap-4 p-6">
                  <div>
                    <h2 className="text-md font-semibold">Demo data</h2>
                    <p className="text-sm text-ink-soft">
                      Replaces everything in this browser with the original sample records.
                    </p>
                  </div>
                  <Button onClick={() => setConfirmReset(true)}>
                    <RotateCcw aria-hidden />
                    Reset demo data
                  </Button>
                </Card>
              </div>
            ),
          },
          {
            value: 'master',
            label: 'Master data',
            content: (
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
                <MasterList
                  listKey="leadSources"
                  title="Lead sources"
                  description="Where leads come from."
                />
                <MasterList
                  listKey="industries"
                  title="Industries"
                  description="Used on leads and accounts."
                />
                <MasterList listKey="regions" title="Regions" description="Lead locations." />
                <MasterList
                  listKey="ticketCategories"
                  title="Ticket categories"
                  description="Types of support issue."
                />
              </div>
            ),
          },
          {
            value: 'pipeline',
            label: 'Pipeline',
            content: (
              <Card className="flex flex-col gap-4 p-6">
                <div>
                  <h2 className="text-md font-semibold">Pipeline stages</h2>
                  <p className="text-sm text-ink-soft">
                    Fixed for now. Editable stages need the backend, because existing deals and
                    reports depend on them.
                  </p>
                </div>
                <ol className="flex flex-wrap items-center gap-2">
                  {[
                    'Discovery',
                    'Requirement Confirmed',
                    'Proposal Sent',
                    'Negotiation',
                    'Won',
                    'Lost',
                  ].map((stage) => (
                    <li key={stage}>
                      <StatusBadge status={stage} />
                    </li>
                  ))}
                </ol>
                <p className="flex items-center gap-1 text-sm text-ink-soft">
                  <ShieldCheck className="size-4" aria-hidden />
                  Won and Lost close a deal and require a reason.
                </p>
              </Card>
            ),
          },
        ]}
      />
      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset demo data?"
        description="All changes you made in this browser will be lost. This can't be undone."
        confirmLabel="Reset data"
        danger
        loading={reset.isPending}
        onConfirm={() => reset.mutate(undefined as never)}
      />
    </>
  )
}
