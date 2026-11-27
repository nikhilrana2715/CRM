import { useQuery } from '@tanstack/react-query'
import { Building2, ExternalLink, Pencil, Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'
import { ActivityTimeline } from '@/components/shared/activity'
import { DataTable, FilterBar, type Column } from '@/components/shared/data-table'
import { FormDrawer, type FieldDef } from '@/components/shared/form-drawer'
import { DetailList, PageHeader } from '@/components/shared/page'
import { EmptyState, ErrorState, PageSkeleton, UserName } from '@/components/shared/states'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, Tabs } from '@/components/ui/primitives'
import { api } from '@/lib/api'
import { useApiMutation, useCan, useCurrentUser, useListState, useMeta } from '@/lib/hooks'
import { formatDate, formatMoney } from '@/lib/utils'
import { CONTACT_METHODS, type Account, type Contact } from '@/types'

const accountSchema = z.object({
  name: z.string().trim().min(1, 'Enter the company name'),
  industry: z.string().min(1, 'Choose an industry'),
  status: z.enum(['Active', 'Prospect', 'Inactive']),
  ownerId: z.string().min(1, 'Choose an owner'),
  address: z.string().optional(),
  website: z.union([
    z.literal(''),
    z.string().trim().url('Enter a full URL, such as https://example.com'),
  ]),
  gstin: z.union([
    z.literal(''),
    z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/, 'Enter a valid 15-character GSTIN'),
  ]),
})

function AccountFormDrawer({
  open,
  onOpenChange,
  account,
  onCreated,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  account?: Account
  onCreated?: (a: Account) => void
}) {
  const meta = useMeta()
  const { data: me } = useCurrentUser()
  const create = useApiMutation(api.accounts.create, {
    success: 'Account created',
    onSuccess: onCreated,
  })
  const update = useApiMutation(
    ({ id, input }: { id: string; input: Partial<Account> }) => api.accounts.update(id, input),
    { success: 'Account updated' },
  )
  const fields: FieldDef[] = [
    { section: 'Company', name: 'name', label: 'Company name', required: true },
    {
      section: 'Company',
      name: 'industry',
      label: 'Industry',
      type: 'select',
      required: true,
      half: true,
      options: meta.master.industries.map((v) => ({ value: v, label: v })),
    },
    {
      section: 'Company',
      name: 'website',
      label: 'Website',
      type: 'url',
      half: true,
      placeholder: 'https://',
    },
    { section: 'Company', name: 'address', label: 'Address', type: 'textarea' },
    {
      section: 'Company',
      name: 'gstin',
      label: 'GSTIN',
      hint: 'Only if this business needs it on invoices.',
    },
    {
      section: 'Ownership',
      name: 'ownerId',
      label: 'Account owner',
      type: 'select',
      required: true,
      half: true,
      options: meta.sellerOptions,
    },
    {
      section: 'Ownership',
      name: 'status',
      label: 'Status',
      type: 'select',
      half: true,
      options: ['Active', 'Prospect', 'Inactive'].map((v) => ({ value: v, label: v })),
    },
  ]
  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={account ? `Edit ${account.name}` : 'Add account'}
      schema={accountSchema}
      fields={fields}
      submitLabel={account ? 'Save changes' : 'Create account'}
      defaults={
        account ?? {
          name: '',
          industry: '',
          website: '',
          address: '',
          gstin: '',
          ownerId: meta.sellerOptions.some((o) => o.value === me?.id) ? me?.id : '',
          status: 'Active',
        }
      }
      onSubmit={(v) => {
        const input = { ...v, address: v.address ?? '' }
        return account ? update.mutateAsync({ id: account.id, input }) : create.mutateAsync(input)
      }}
    />
  )
}

const ACCOUNT_FILTERS = ['status', 'industry', 'ownerId']

export function AccountsPage() {
  const state = useListState({ sortBy: 'name' })
  const params = state.listParams(ACCOUNT_FILTERS)
  const meta = useMeta()
  const can = useCan()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  const query = useQuery({
    queryKey: ['accounts', params],
    queryFn: () => api.accounts.list(params),
  })

  const columns: Column<Account>[] = [
    {
      key: 'name',
      header: 'Company',
      sortable: true,
      fixed: true,
      render: (a) => (
        <Link
          to={`/accounts/${a.id}`}
          onClick={(e) => e.stopPropagation()}
          className="rounded-chip font-medium text-ink hover:underline"
        >
          {a.name}
        </Link>
      ),
    },
    { key: 'industry', header: 'Industry', sortable: true, render: (a) => a.industry },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (a) => <StatusBadge status={a.status} />,
    },
    {
      key: 'ownerId',
      header: 'Owner',
      render: (a) => <UserName name={meta.userName(a.ownerId)} />,
    },
    { key: 'address', header: 'Address', hiddenByDefault: true, render: (a) => a.address },
    {
      key: 'createdAt',
      header: 'Created',
      sortable: true,
      render: (a) => <span className="whitespace-nowrap">{formatDate(a.createdAt)}</span>,
    },
  ]

  return (
    <>
      <PageHeader
        title="Accounts"
        description="Companies you sell to or support."
        actions={
          can('accounts.manage') && (
            <Button variant="primary" onClick={() => setAdding(true)}>
              <Plus aria-hidden />
              Add account
            </Button>
          )
        }
      />
      <FilterBar
        state={state}
        searchLabel="Search accounts"
        filters={[
          {
            key: 'status',
            label: 'Status',
            options: ['Active', 'Prospect', 'Inactive'].map((v) => ({ value: v, label: v })),
          },
          {
            key: 'industry',
            label: 'Industry',
            options: meta.master.industries.map((v) => ({ value: v, label: v })),
          },
          { key: 'ownerId', label: 'Owner', options: meta.sellerOptions },
        ]}
      />
      <Card>
        <DataTable
          caption="Accounts"
          columns={columns}
          query={query}
          state={state}
          rowHref={(a) => `/accounts/${a.id}`}
          empty={
            <EmptyState
              icon={Building2}
              title="No accounts found"
              description="Accounts are created when you convert a lead, or you can add one yourself."
            />
          }
        />
      </Card>
      <AccountFormDrawer
        open={adding}
        onOpenChange={setAdding}
        onCreated={(a) => navigate(`/accounts/${a.id}`)}
      />
    </>
  )
}

export function AccountDetailPage() {
  const { id = '' } = useParams()
  const meta = useMeta()
  const can = useCan()
  const [editing, setEditing] = useState(false)
  const [addingContact, setAddingContact] = useState(false)
  const [tab, setTab] = useState('activity')
  const query = useQuery({ queryKey: ['account', id], queryFn: () => api.accounts.get(id) })
  const crumbs = [{ label: 'Accounts', href: '/accounts' }]

  if (query.isLoading) return <PageSkeleton />
  if (query.error || !query.data) {
    return (
      <>
        <PageHeader title="Account" crumbs={crumbs} />
        <Card>
          <ErrorState error={query.error} onRetry={query.refetch} />
        </Card>
      </>
    )
  }
  const { account, contacts, deals, tickets } = query.data
  const open = deals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost')

  return (
    <>
      <PageHeader
        title={account.name}
        description={account.industry}
        crumbs={crumbs}
        meta={<StatusBadge status={account.status} />}
        actions={
          can('accounts.manage') && (
            <Button onClick={() => setEditing(true)}>
              <Pencil aria-hidden />
              Edit
            </Button>
          )
        }
      />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Card className="pb-4">
          <CardHeader title="Details" />
          <div className="px-6 pt-4">
            <DetailList
              items={[
                { label: 'Owner', value: <UserName name={meta.userName(account.ownerId)} /> },
                {
                  label: 'Open deals',
                  value: (
                    <span className="tnum">
                      {open.length} · {formatMoney(open.reduce((s, d) => s + d.amount, 0))}
                    </span>
                  ),
                },
                {
                  label: 'Website',
                  value: account.website && (
                    <a
                      href={account.website}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 rounded-chip break-all text-primary-ink hover:underline"
                    >
                      {account.website.replace(/^https?:\/\//, '')}
                      <ExternalLink className="size-3 shrink-0" aria-hidden />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  ),
                },
                { label: 'GSTIN', value: account.gstin },
                { label: 'Address', value: account.address },
                { label: 'Customer since', value: formatDate(account.createdAt) },
              ]}
            />
          </div>
        </Card>
        <Card className="p-6 pt-4 lg:col-span-2">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              {
                value: 'activity',
                label: 'Activity',
                content: <ActivityTimeline type="account" id={account.id} name={account.name} />,
              },
              {
                value: 'contacts',
                label: `Contacts (${contacts.length})`,
                content: (
                  <div className="flex flex-col gap-2">
                    {can('contacts.manage') && (
                      <div>
                        <Button size="sm" onClick={() => setAddingContact(true)}>
                          <Plus aria-hidden />
                          Add contact
                        </Button>
                      </div>
                    )}
                    {contacts.length === 0 && (
                      <EmptyState
                        icon={Users}
                        title="No contacts yet"
                        description="Add the people you deal with at this company."
                      />
                    )}
                    <ul className="divide-y divide-line">
                      {contacts.map((c) => (
                        <li
                          key={c.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2"
                        >
                          <span>
                            <Link
                              to={`/contacts/${c.id}`}
                              className="rounded-chip font-medium hover:underline"
                            >
                              {c.name}
                            </Link>
                            <span className="block text-sm text-ink-soft">{c.designation}</span>
                          </span>
                          <span className="text-sm text-ink-soft">{c.phone}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ),
              },
              ...(can('deals.view')
                ? [
                    {
                      value: 'deals',
                      label: `Deals (${deals.length})`,
                      content: deals.length ? (
                        <ul className="divide-y divide-line">
                          {deals.map((d) => (
                            <li
                              key={d.id}
                              className="flex flex-wrap items-center justify-between gap-2 py-2"
                            >
                              <span>
                                <Link
                                  to={`/opportunities?deal=${d.id}`}
                                  className="rounded-chip font-medium hover:underline"
                                >
                                  {d.name}
                                </Link>
                                <span className="tnum block text-sm text-ink-soft">
                                  {formatMoney(d.amount)} · closes {formatDate(d.closeDate)}
                                </span>
                              </span>
                              <StatusBadge status={d.stage} />
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <EmptyState
                          icon={Building2}
                          title="No deals yet"
                          description="Deals linked to this account will appear here."
                        />
                      ),
                    },
                  ]
                : []),
              ...(can('tickets.view')
                ? [
                    {
                      value: 'tickets',
                      label: `Tickets (${tickets.length})`,
                      content: tickets.length ? (
                        <ul className="divide-y divide-line">
                          {tickets.map((t) => (
                            <li
                              key={t.id}
                              className="flex flex-wrap items-center justify-between gap-2 py-2"
                            >
                              <span>
                                <Link
                                  to={`/support?ticket=${t.id}`}
                                  className="rounded-chip font-medium hover:underline"
                                >
                                  {t.number}: {t.subject}
                                </Link>
                                <span className="block text-sm text-ink-soft">
                                  {t.category} · {formatDate(t.createdAt)}
                                </span>
                              </span>
                              <StatusBadge status={t.status} />
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <EmptyState
                          icon={Building2}
                          title="No tickets"
                          description="Support tickets from this account will appear here."
                        />
                      ),
                    },
                  ]
                : []),
            ]}
          />
        </Card>
      </div>
      <AccountFormDrawer open={editing} onOpenChange={setEditing} account={account} />
      <ContactFormDrawer
        open={addingContact}
        onOpenChange={setAddingContact}
        accountId={account.id}
      />
    </>
  )
}

const contactSchema = z.object({
  name: z.string().trim().min(1, 'Enter the contact name'),
  designation: z.string().optional(),
  accountId: z.string().min(1, 'Choose an account'),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s-]{10,16}$/, 'Enter a valid phone number'),
  email: z.union([z.literal(''), z.string().trim().email('Enter a valid email')]),
  preferredMethod: z.enum(CONTACT_METHODS),
  ownerId: z.string().min(1, 'Choose an owner'),
})

function ContactFormDrawer({
  open,
  onOpenChange,
  contact,
  accountId,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  contact?: Contact
  accountId?: string
}) {
  const meta = useMeta()
  const { data: me } = useCurrentUser()
  const { data: accounts = [] } = useQuery({
    queryKey: ['account-options'],
    queryFn: api.accounts.options,
    enabled: open,
  })
  const create = useApiMutation(api.contacts.create, { success: 'Contact created' })
  const update = useApiMutation(
    ({ id, input }: { id: string; input: Partial<Contact> }) => api.contacts.update(id, input),
    { success: 'Contact updated' },
  )
  const fields: FieldDef[] = [
    { name: 'name', label: 'Name', required: true, half: true },
    { name: 'designation', label: 'Designation', half: true },
    { name: 'accountId', label: 'Account', type: 'select', required: true, options: accounts },
    { name: 'phone', label: 'Phone', type: 'tel', required: true, half: true },
    { name: 'email', label: 'Email', type: 'email', half: true },
    {
      name: 'preferredMethod',
      label: 'Preferred communication',
      type: 'select',
      half: true,
      options: CONTACT_METHODS.map((v) => ({ value: v, label: v })),
    },
    {
      name: 'ownerId',
      label: 'Owner',
      type: 'select',
      required: true,
      half: true,
      options: meta.sellerOptions,
    },
  ]
  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={contact ? `Edit ${contact.name}` : 'Add contact'}
      schema={contactSchema}
      fields={fields}
      submitLabel={contact ? 'Save changes' : 'Create contact'}
      defaults={
        contact ?? {
          name: '',
          designation: '',
          accountId: accountId ?? '',
          phone: '',
          email: '',
          preferredMethod: 'Phone',
          ownerId: meta.sellerOptions.some((o) => o.value === me?.id) ? me?.id : '',
        }
      }
      onSubmit={(v) => {
        const input = { ...v, designation: v.designation ?? '' }
        return contact ? update.mutateAsync({ id: contact.id, input }) : create.mutateAsync(input)
      }}
    />
  )
}

const CONTACT_FILTERS = ['preferredMethod']

export function ContactsPage() {
  const state = useListState({ sortBy: 'name' })
  const params = state.listParams(CONTACT_FILTERS)
  const meta = useMeta()
  const can = useCan()
  const [adding, setAdding] = useState(false)
  const query = useQuery({
    queryKey: ['contacts', params],
    queryFn: () => api.contacts.list(params),
  })
  type Row = Contact & { accountName: string }

  const columns: Column<Row>[] = [
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      fixed: true,
      render: (c) => (
        <span className="block min-w-40">
          <Link
            to={`/contacts/${c.id}`}
            onClick={(e) => e.stopPropagation()}
            className="rounded-chip font-medium text-ink hover:underline"
          >
            {c.name}
          </Link>
          <span className="block text-sm text-ink-soft">{c.designation}</span>
        </span>
      ),
    },
    {
      key: 'accountName',
      header: 'Account',
      sortable: true,
      render: (c) => (
        <Link
          to={`/accounts/${c.accountId}`}
          onClick={(e) => e.stopPropagation()}
          className="rounded-chip hover:underline"
        >
          {c.accountName}
        </Link>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (c) => <span className="whitespace-nowrap">{c.phone}</span>,
    },
    { key: 'email', header: 'Email', sortable: true, render: (c) => c.email },
    { key: 'preferredMethod', header: 'Prefers', render: (c) => c.preferredMethod },
    {
      key: 'ownerId',
      header: 'Owner',
      hiddenByDefault: true,
      render: (c) => <UserName name={meta.userName(c.ownerId)} />,
    },
  ]

  return (
    <>
      <PageHeader
        title="Contacts"
        description="The people you deal with at each account."
        actions={
          can('contacts.manage') && (
            <Button variant="primary" onClick={() => setAdding(true)}>
              <Plus aria-hidden />
              Add contact
            </Button>
          )
        }
      />
      <FilterBar
        state={state}
        searchLabel="Search contacts"
        filters={[
          {
            key: 'preferredMethod',
            label: 'Prefers',
            options: CONTACT_METHODS.map((v) => ({ value: v, label: v })),
          },
        ]}
      />
      <Card>
        <DataTable
          caption="Contacts"
          columns={columns}
          query={query}
          state={state}
          rowHref={(c) => `/contacts/${c.id}`}
          empty={
            <EmptyState
              icon={Users}
              title="No contacts found"
              description="Try a different search, or add a contact."
            />
          }
        />
      </Card>
      <ContactFormDrawer open={adding} onOpenChange={setAdding} />
    </>
  )
}

export function ContactDetailPage() {
  const { id = '' } = useParams()
  const meta = useMeta()
  const can = useCan()
  const [editing, setEditing] = useState(false)
  const query = useQuery({ queryKey: ['contact', id], queryFn: () => api.contacts.get(id) })
  const crumbs = [{ label: 'Contacts', href: '/contacts' }]
  if (query.isLoading) return <PageSkeleton />
  if (query.error || !query.data) {
    return (
      <>
        <PageHeader title="Contact" crumbs={crumbs} />
        <Card>
          <ErrorState error={query.error} onRetry={query.refetch} />
        </Card>
      </>
    )
  }
  const { contact, account } = query.data
  return (
    <>
      <PageHeader
        title={contact.name}
        description={contact.designation}
        crumbs={crumbs}
        actions={
          can('contacts.manage') && (
            <Button onClick={() => setEditing(true)}>
              <Pencil aria-hidden />
              Edit
            </Button>
          )
        }
      />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Card className="pb-4">
          <CardHeader title="Details" />
          <div className="px-6 pt-4">
            <DetailList
              items={[
                {
                  label: 'Account',
                  value: account && (
                    <Link
                      to={`/accounts/${account.id}`}
                      className="rounded-chip text-primary-ink hover:underline"
                    >
                      {account.name}
                    </Link>
                  ),
                },
                { label: 'Owner', value: <UserName name={meta.userName(contact.ownerId)} /> },
                {
                  label: 'Phone',
                  value: (
                    <a
                      href={`tel:${contact.phone}`}
                      className="rounded-chip text-primary-ink hover:underline"
                    >
                      {contact.phone}
                    </a>
                  ),
                },
                {
                  label: 'Email',
                  wide: true,
                  value: contact.email && (
                    <a
                      href={`mailto:${contact.email}`}
                      className="rounded-chip break-all text-primary-ink hover:underline"
                    >
                      {contact.email}
                    </a>
                  ),
                },
                { label: 'Prefers', value: contact.preferredMethod },
              ]}
            />
          </div>
        </Card>
        <Card className="pb-4 lg:col-span-2">
          <CardHeader title="Interaction history" />
          <div className="px-6 pt-4">
            <ActivityTimeline type="contact" id={contact.id} name={contact.name} />
          </div>
        </Card>
      </div>
      <ContactFormDrawer open={editing} onOpenChange={setEditing} contact={contact} />
    </>
  )
}
