import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { FormDrawer, type FieldDef } from '@/components/shared/form-drawer'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/field'
import { Select } from '@/components/ui/select'
import { api } from '@/lib/api'
import { useApiMutation, useCurrentUser, useDebounced, useMeta } from '@/lib/hooks'
import { daysFromNow, formatMoney, parseCsv, toDateInput } from '@/lib/utils'
import { PRIORITIES, type Lead } from '@/types'

const leadSchema = z.object({
  name: z.string().trim().min(1, 'Enter the lead name'),
  company: z.string().trim().min(1, 'Enter the company'),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s-]{10,16}$/, 'Enter a valid phone number'),
  email: z.union([z.literal(''), z.string().trim().email('Enter a valid email')]),
  location: z.string().optional(),
  industry: z.string().optional(),
  source: z.string().min(1, 'Choose a source'),
  requirement: z.string().optional(),
  estimatedValue: z.coerce.number({ error: 'Enter an amount' }).min(0, 'Cannot be negative'),
  ownerId: z.string().min(1, 'Choose an owner'),
  priority: z.enum(PRIORITIES),
  nextFollowUp: z.string().optional(),
})

function DuplicateWarning({
  email,
  phone,
  ignoreId,
}: {
  email: string
  phone: string
  ignoreId?: string
}) {
  const e = useDebounced(email ?? '', 400)
  const p = useDebounced(phone ?? '', 400)
  const { data = [] } = useQuery({
    queryKey: ['lead-duplicates', e, p, ignoreId],
    queryFn: () => api.leads.duplicates(e, p, ignoreId),
    enabled: e.includes('@') || p.replace(/\D/g, '').length >= 10,
  })
  if (!data.length) return null
  return (
    <div
      role="status"
      className="flex gap-2 rounded-control bg-warning-tint px-3 py-2 text-sm text-warning-ink"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>
        Possible duplicate:{' '}
        {data.slice(0, 3).map((d, i) => (
          <span key={d.id}>
            {i > 0 && ', '}
            <Link to={`/leads/${d.id}`} className="font-medium underline">
              {d.name} ({d.company})
            </Link>
          </span>
        ))}
        . Check it before you save.
      </p>
    </div>
  )
}

export function LeadFormDrawer({
  open,
  onOpenChange,
  lead,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  lead?: Lead
  onCreated?: (lead: Lead) => void
}) {
  const meta = useMeta()
  const { data: me } = useCurrentUser()
  const create = useApiMutation(api.leads.create, { success: 'Lead created', onSuccess: onCreated })
  const update = useApiMutation(
    ({ id, input }: { id: string; input: Partial<Lead> }) => api.leads.update(id, input),
    {
      success: 'Lead updated',
    },
  )
  const toOpts = (items: string[]) => items.map((v) => ({ value: v, label: v }))
  const fields: FieldDef[] = [
    { section: 'Contact', name: 'name', label: 'Lead name', required: true, half: true },
    { section: 'Contact', name: 'company', label: 'Company', required: true, half: true },
    {
      section: 'Contact',
      name: 'phone',
      label: 'Phone',
      type: 'tel',
      required: true,
      half: true,
      placeholder: '+91 98765 43210',
    },
    { section: 'Contact', name: 'email', label: 'Email', type: 'email', half: true },
    {
      section: 'Business',
      name: 'location',
      label: 'Location',
      type: 'select',
      half: true,
      options: toOpts(meta.master.regions),
    },
    {
      section: 'Business',
      name: 'industry',
      label: 'Industry',
      type: 'select',
      half: true,
      options: toOpts(meta.master.industries),
    },
    {
      section: 'Business',
      name: 'requirement',
      label: 'Requirement',
      type: 'textarea',
      placeholder: 'What does this customer need?',
    },
    {
      section: 'Sales',
      name: 'source',
      label: 'Lead source',
      type: 'select',
      required: true,
      half: true,
      options: toOpts(meta.master.leadSources),
    },
    {
      section: 'Sales',
      name: 'estimatedValue',
      label: 'Estimated value (₹)',
      type: 'number',
      required: true,
      half: true,
    },
    {
      section: 'Sales',
      name: 'ownerId',
      label: 'Owner',
      type: 'select',
      required: true,
      half: true,
      options: meta.sellerOptions,
    },
    {
      section: 'Sales',
      name: 'priority',
      label: 'Priority',
      type: 'select',
      half: true,
      options: toOpts([...PRIORITIES]),
    },
    { section: 'Sales', name: 'nextFollowUp', label: 'Next follow-up', type: 'date', half: true },
  ]

  const defaultOwner = meta.sellerOptions.some((o) => o.value === me?.id) ? me?.id : ''
  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={lead ? `Edit ${lead.name}` : 'Add lead'}
      schema={leadSchema}
      fields={fields}
      submitLabel={lead ? 'Save changes' : 'Create lead'}
      defaults={
        lead
          ? { ...lead, nextFollowUp: toDateInput(lead.nextFollowUp) }
          : {
              name: '',
              company: '',
              phone: '',
              email: '',
              location: '',
              industry: '',
              source: '',
              requirement: '',
              estimatedValue: '',
              ownerId: defaultOwner,
              priority: 'Medium',
              nextFollowUp: '',
            }
      }
      renderExtra={(v) => <DuplicateWarning email={v.email} phone={v.phone} ignoreId={lead?.id} />}
      onSubmit={(v) => {
        const input = {
          ...v,
          email: v.email ?? '',
          location: v.location ?? '',
          industry: v.industry ?? '',
          requirement: v.requirement ?? '',
          nextFollowUp: v.nextFollowUp ? new Date(v.nextFollowUp).toISOString() : null,
        }
        return lead ? update.mutateAsync({ id: lead.id, input }) : create.mutateAsync(input)
      }}
    />
  )
}

export function ConvertLeadDialog({
  lead,
  open,
  onOpenChange,
  onDone,
}: {
  lead: Lead
  open: boolean
  onOpenChange: (open: boolean) => void
  onDone: () => void
}) {
  const { data: accounts = [] } = useQuery({
    queryKey: ['account-options'],
    queryFn: api.accounts.options,
    enabled: open,
  })
  const match = accounts.find((a) => a.label.toLowerCase() === lead.company.toLowerCase())
  const [mode, setMode] = useState<'new' | 'existing'>('new')
  const [accountId, setAccountId] = useState('')
  const [createDeal, setCreateDeal] = useState(true)
  const [dealName, setDealName] = useState(`${lead.company} - New deal`)
  const [amount, setAmount] = useState(String(lead.estimatedValue))
  const [closeDate, setCloseDate] = useState(toDateInput(daysFromNow(45)))
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Avoid creating a duplicate account when one with this company name already exists.
  useEffect(() => {
    if (match) {
      setMode('existing')
      setAccountId(match.value)
    }
  }, [match])

  const convert = useApiMutation(
    () =>
      api.leads.convert(lead.id, {
        accountMode: mode,
        accountId,
        createDeal,
        dealName,
        dealAmount: Number(amount),
        closeDate,
      }),
    {
      success: 'Lead converted',
      onSuccess: onDone,
    },
  )

  const submit = () => {
    const next: Record<string, string> = {}
    if (mode === 'existing' && !accountId) next.accountId = 'Choose an account'
    if (createDeal) {
      if (!dealName.trim()) next.dealName = 'Enter a deal name'
      if (!(Number(amount) > 0)) next.amount = 'Enter an amount above 0'
      if (!closeDate) next.closeDate = 'Choose a close date'
    }
    setErrors(next)
    if (!Object.keys(next).length) convert.mutate()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Convert ${lead.name}`}
      description="Creates the contact and links it to an account. All of this saves together, or not at all."
      footer={
        <>
          <Button onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="primary" loading={convert.isPending} onClick={submit}>
            Convert lead
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {match && (
          <p role="status" className="rounded-control bg-blue-tint px-3 py-2 text-sm text-blue-ink">
            An account named “{match.label}” already exists, so we've selected it to avoid a
            duplicate.
          </p>
        )}
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">Account</legend>
          <label className="flex items-center gap-2 text-base">
            <input
              type="radio"
              name="mode"
              className="accent-primary"
              checked={mode === 'new'}
              onChange={() => setMode('new')}
            />
            Create new account: {lead.company}
          </label>
          <label className="flex items-center gap-2 text-base">
            <input
              type="radio"
              name="mode"
              className="accent-primary"
              checked={mode === 'existing'}
              onChange={() => setMode('existing')}
            />
            Link to an existing account
          </label>
        </fieldset>
        {mode === 'existing' && (
          <Field
            label="Existing account"
            htmlFor="convert-account"
            required
            error={errors.accountId}
          >
            <Select
              id="convert-account"
              value={accountId}
              onChange={setAccountId}
              options={accounts}
              invalid={!!errors.accountId}
            />
          </Field>
        )}
        <label className="flex items-center gap-2 text-base font-medium">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={createDeal}
            onChange={(e) => setCreateDeal(e.target.checked)}
          />
          Also create an opportunity
        </label>
        {createDeal && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Deal name"
              htmlFor="deal-name"
              required
              error={errors.dealName}
              className="sm:col-span-2"
            >
              <Input
                id="deal-name"
                value={dealName}
                aria-invalid={!!errors.dealName}
                onChange={(e) => setDealName(e.target.value)}
              />
            </Field>
            <Field
              label="Amount (₹)"
              htmlFor="deal-amount"
              required
              error={errors.amount}
              hint={Number(amount) > 0 ? formatMoney(Number(amount)) : undefined}
            >
              <Input
                id="deal-amount"
                type="number"
                min={0}
                value={amount}
                aria-invalid={!!errors.amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </Field>
            <Field label="Expected close" htmlFor="deal-close" required error={errors.closeDate}>
              <Input
                id="deal-close"
                type="date"
                value={closeDate}
                aria-invalid={!!errors.closeDate}
                onChange={(e) => setCloseDate(e.target.value)}
              />
            </Field>
          </div>
        )}
      </div>
    </Dialog>
  )
}

const MAX_IMPORT_BYTES = 2 * 1024 * 1024

export function ImportLeadsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [rows, setRows] = useState<Record<string, string>[] | null>(null)
  const [error, setError] = useState('')
  const importLeads = useApiMutation((r: Record<string, string>[]) => api.leads.import(r))
  const result = importLeads.data

  const close = (next: boolean) => {
    if (!next) {
      setRows(null)
      setError('')
      importLeads.reset()
    }
    onOpenChange(next)
  }

  const onFile = async (file?: File) => {
    setError('')
    setRows(null)
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.csv')) return setError('Choose a .csv file.')
    if (file.size > MAX_IMPORT_BYTES)
      return setError('This file is larger than 2 MB. Split it and import again.')
    const parsed = parseCsv(await file.text())
    if (!parsed.length) return setError('This file has no data rows.')
    if (!('Name' in parsed[0]) && !('Lead Name' in parsed[0]))
      return setError('The file needs a “Name” column.')
    setRows(parsed)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={close}
      title="Import leads"
      description="Upload a CSV with these columns: Name, Company, Phone, Email, Location, Industry, Source, Requirement, Estimated Value."
      footer={
        result ? (
          <Button variant="primary" onClick={() => close(false)}>
            Done
          </Button>
        ) : (
          <>
            <Button onClick={() => close(false)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!rows}
              loading={importLeads.isPending}
              onClick={() => rows && importLeads.mutate(rows)}
            >
              <Upload aria-hidden />
              {rows ? `Import ${rows.length} rows` : 'Import'}
            </Button>
          </>
        )
      }
    >
      {result ? (
        <div className="flex flex-col gap-2 text-base" role="status">
          <p className="font-medium text-ink">
            {result.created} leads imported, {result.skipped.length} skipped.
          </p>
          {result.skipped.length > 0 && (
            <ul className="max-h-48 list-disc overflow-y-auto pl-4 text-sm text-ink-soft">
              {result.skipped.map((s) => (
                <li key={s.row}>
                  Row {s.row}: {s.reason}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <Field
          label="CSV file"
          htmlFor="import-file"
          error={error}
          hint={
            rows
              ? `${rows.length} rows ready. Duplicate emails and phones will be skipped.`
              : 'Up to 2 MB.'
          }
        >
          <Input
            id="import-file"
            type="file"
            accept=".csv,text/csv"
            className="h-auto py-2"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </Field>
      )}
    </Dialog>
  )
}
