/**
 * Mock of the REST API in roadmap section 9. Every function maps to a future `/api/v1` endpoint and
 * returns the same shape, so screens will not change when this file is swapped for a real client.
 * Rules enforced here (auth, ownership, stage transitions) must be enforced again by the backend.
 */
import { createSeed, DB_VERSION, type Database } from '@/lib/mock/seed'
import { can, type Permission } from '@/lib/permissions'
import { useSession } from '@/lib/session'
import type {
  Account,
  Activity,
  ActivityDisplayStatus,
  AuditLog,
  Contact,
  DealStage,
  Lead,
  ListParams,
  MasterData,
  Opportunity,
  OrgSettings,
  Paged,
  RelatedType,
  RoleKey,
  Ticket,
  User,
} from '@/types'
import { DEAL_STAGES, OPEN_STAGES, TICKET_STATUSES } from '@/types'

export class ApiError extends Error {
  code: string
  details?: Record<string, string>
  requestId: string
  constructor(code: string, message: string, details?: Record<string, string>) {
    super(message)
    this.code = code
    this.details = details
    this.requestId = `req_${Math.random().toString(36).slice(2, 10)}`
  }
}

const STORAGE_KEY = 'crm-demo-db'

function load(): Database {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Database
      if (parsed.version === DB_VERSION) return parsed
    }
  } catch {
    /* Storage is unavailable or corrupt: fall back to fresh seed data. */
  }
  return createSeed()
}

let db = load()

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch {
    /* Demo data simply will not survive a reload. */
  }
}

/** All writes run on a copy, so a failure leaves no partial records (roadmap section 10). */
function tx<T>(fn: (draft: Database) => T): T {
  const draft = structuredClone(db)
  const result = fn(draft)
  db = draft
  save()
  return result
}

const respond = async <T>(fn: () => T): Promise<T> => {
  await new Promise((resolve) => setTimeout(resolve, 120 + Math.random() * 160))
  return fn()
}

const newId = (prefix: string) => `${prefix}_${crypto.randomUUID().slice(0, 8)}`
const now = () => new Date().toISOString()

function currentUser(): User {
  const user = db.users.find((u) => u.id === useSession.getState().userId)
  if (!user || user.status !== 'Active')
    throw new ApiError('UNAUTHENTICATED', 'Please sign in again.')
  return user
}

function requirePermission(permission: Permission): User {
  const user = currentUser()
  if (!can(user.role, permission)) {
    throw new ApiError('FORBIDDEN', 'You do not have permission to do this.')
  }
  return user
}

/** Null means no owner restriction. */
function visibleOwners(user: User): string[] | null {
  if (user.role === 'sales_executive') return [user.id]
  if (user.role === 'sales_manager') {
    return db.users.filter((u) => u.teamId === user.teamId).map((u) => u.id)
  }
  return null
}

function assertVisible(user: User, ownerId: string) {
  const owners = visibleOwners(user)
  if (owners && !owners.includes(ownerId)) {
    throw new ApiError('FORBIDDEN', 'This record belongs to another team.')
  }
}

function audit(
  draft: Database,
  user: User,
  action: string,
  entityType: string,
  entityName: string,
) {
  const entry: AuditLog = {
    id: newId('log'),
    userId: user.id,
    action,
    entityType,
    entityName,
    at: now(),
  }
  draft.auditLogs.unshift(entry)
}

function page<T>(
  rows: T[],
  params: ListParams,
  searchFields: (row: T) => (string | undefined)[],
): Paged<T> {
  const q = params.q?.trim().toLowerCase()
  let out = q
    ? rows.filter((row) => searchFields(row).some((v) => v?.toLowerCase().includes(q)))
    : [...rows]
  if (params.sortBy) {
    const key = params.sortBy as keyof T
    const dir = params.sortDir === 'desc' ? -1 : 1
    out = out.sort((a, b) => {
      const x = a[key]
      const y = b[key]
      if (x == null) return 1
      if (y == null) return -1
      return (typeof x === 'number' ? x - (y as number) : String(x).localeCompare(String(y))) * dir
    })
  }
  const pageSize = params.pageSize ?? 10
  const total = out.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(params.page ?? 1, totalPages)
  return {
    data: out.slice((current - 1) * pageSize, current * pageSize),
    meta: { page: current, pageSize, total, totalPages },
  }
}

const matches = (value: string | undefined, filter: string | undefined) =>
  !filter || filter === 'all' || value === filter

export function activityDisplayStatus(a: Activity): ActivityDisplayStatus {
  return a.status === 'Pending' && new Date(a.dueAt).getTime() < Date.now() ? 'Overdue' : a.status
}

function duplicateLeads(email: string, phone: string, ignoreId?: string) {
  const normPhone = phone.replace(/\D/g, '')
  return db.leads.filter(
    (l) =>
      l.id !== ignoreId &&
      !l.archivedAt &&
      ((email && l.email.toLowerCase() === email.toLowerCase()) ||
        (normPhone && l.phone.replace(/\D/g, '') === normPhone)),
  )
}

/* ---------- Analytics: one definition per KPI (roadmap section 17), shared by all screens ---------- */

export interface AnalyticsFilters {
  from: string
  to: string
  teamId?: string
  ownerId?: string
  source?: string
  status?: string
}

export interface Kpis {
  totalLeads: number
  newLeads: number
  qualifiedLeads: number
  openOpportunities: number
  openValue: number
  wonDeals: number
  revenue: number
  target: number
  targetAchievement: number
  conversionRate: number
  overdueActivities: number
  ticketResolutionRate: number
}

function computeAnalytics(user: User, f: AnalyticsFilters) {
  const scope = visibleOwners(user)
  const teamUsers =
    f.teamId && f.teamId !== 'all'
      ? db.users.filter((u) => u.teamId === f.teamId).map((u) => u.id)
      : null
  const ownerOk = (id: string) =>
    (!scope || scope.includes(id)) &&
    (!teamUsers || teamUsers.includes(id)) &&
    matches(id, f.ownerId)

  // Support staff own few sales records, so their activity lists show only their own work.
  const activityOwnerOk = (id: string) =>
    user.role === 'support_executive' ? id === user.id : ownerOk(id)

  const from = new Date(f.from).getTime()
  const to = new Date(f.to).getTime() + 86_399_999
  const span = to - from

  const leads = db.leads.filter(
    (l) =>
      !l.archivedAt &&
      ownerOk(l.ownerId) &&
      matches(l.source, f.source) &&
      matches(l.status, f.status),
  )
  const deals = db.opportunities.filter((o) => ownerOk(o.ownerId) && matches(o.source, f.source))
  const sellers = db.users.filter((u) => u.monthlyTarget > 0 && ownerOk(u.id))

  const kpisFor = (start: number, end: number): Kpis => {
    const inRange = (iso?: string) => {
      if (!iso) return false
      const t = new Date(iso).getTime()
      return t >= start && t <= end
    }
    const periodLeads = leads.filter((l) => inRange(l.createdAt))
    const won = deals.filter((o) => o.stage === 'Won' && inRange(o.closedAt))
    const open = deals.filter((o) => o.stage !== 'Won' && o.stage !== 'Lost')
    const revenue = won.reduce((sum, o) => sum + o.amount, 0)
    const months = Math.max(1, Math.round((end - start) / (30 * 86_400_000)))
    const target = sellers.reduce((sum, u) => sum + u.monthlyTarget, 0) * months
    const converted = periodLeads.filter((l) => l.status === 'Converted').length
    const closedTickets = db.tickets.filter(
      (t) => inRange(t.createdAt) && (t.status === 'Resolved' || t.status === 'Closed'),
    ).length
    const resolved = db.tickets.filter(
      (t) => inRange(t.createdAt) && t.status === 'Resolved',
    ).length
    return {
      totalLeads: periodLeads.length,
      newLeads: periodLeads.filter((l) => l.status === 'New').length,
      qualifiedLeads: periodLeads.filter((l) => l.status === 'Qualified').length,
      openOpportunities: open.length,
      openValue: open.reduce((sum, o) => sum + o.amount, 0),
      wonDeals: won.length,
      revenue,
      target,
      targetAchievement: target ? (revenue / target) * 100 : 0,
      conversionRate: periodLeads.length ? (converted / periodLeads.length) * 100 : 0,
      overdueActivities: db.activities.filter(
        (a) => activityOwnerOk(a.ownerId) && activityDisplayStatus(a) === 'Overdue',
      ).length,
      ticketResolutionRate: closedTickets ? (resolved / closedTickets) * 100 : 0,
    }
  }

  const inPeriod = (iso?: string) => {
    if (!iso) return false
    const t = new Date(iso).getTime()
    return t >= from && t <= to
  }

  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(new Date().getFullYear(), new Date().getMonth() - 5 + i, 1)
    return {
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleString('en-IN', { month: 'short' }),
      date: d,
    }
  })
  const monthKey = (iso: string) => {
    const d = new Date(iso)
    return `${d.getFullYear()}-${d.getMonth()}`
  }
  const monthlyTarget = sellers.reduce((sum, u) => sum + u.monthlyTarget, 0)
  const trend = months.map((m) => {
    const won = deals.filter(
      (o) => o.stage === 'Won' && o.closedAt && monthKey(o.closedAt) === m.key,
    )
    return {
      month: m.label,
      revenue: won.reduce((s, o) => s + o.amount, 0),
      target: monthlyTarget,
      deals: won.length,
    }
  })

  const pipeline = OPEN_STAGES.map((stage) => {
    const items = deals.filter((o) => o.stage === stage)
    return { stage, count: items.length, value: items.reduce((s, o) => s + o.amount, 0) }
  })

  const wonInPeriod = deals.filter((o) => o.stage === 'Won' && inPeriod(o.closedAt))
  const lostInPeriod = deals.filter((o) => o.stage === 'Lost' && inPeriod(o.closedAt))

  const salespeople = sellers
    .map((u) => {
      const won = wonInPeriod.filter((o) => o.ownerId === u.id)
      const revenue = won.reduce((s, o) => s + o.amount, 0)
      const lost = lostInPeriod.filter((o) => o.ownerId === u.id).length
      const target = u.monthlyTarget * Math.max(1, Math.round(span / (30 * 86_400_000)))
      const ownedLeads = leads.filter((l) => l.ownerId === u.id && inPeriod(l.createdAt))
      return {
        id: u.id,
        name: u.name,
        team: db.teams.find((t) => t.id === u.teamId)?.name ?? '—',
        revenue,
        target,
        achievement: target ? (revenue / target) * 100 : 0,
        won: won.length,
        lost,
        open: deals.filter((o) => o.ownerId === u.id && o.stage !== 'Won' && o.stage !== 'Lost')
          .length,
        leads: ownedLeads.length,
        converted: ownedLeads.filter((l) => l.status === 'Converted').length,
      }
    })
    .sort((a, b) => b.revenue - a.revenue)

  const revenueByTeam = db.teams
    .map((t) => ({
      id: t.id,
      team: t.name,
      revenue: salespeople.filter((p) => p.team === t.name).reduce((s, p) => s + p.revenue, 0),
      target: salespeople.filter((p) => p.team === t.name).reduce((s, p) => s + p.target, 0),
    }))
    .filter((t) => t.target > 0)

  const reasonCounts = (items: Opportunity[]) =>
    Object.entries(
      items.reduce<Record<string, number>>((acc, o) => {
        const key = o.closeReason ?? 'Not recorded'
        acc[key] = (acc[key] ?? 0) + 1
        return acc
      }, {}),
    )
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count)

  const topCustomers = Object.entries(
    wonInPeriod.reduce<Record<string, number>>((acc, o) => {
      acc[o.accountId] = (acc[o.accountId] ?? 0) + o.amount
      return acc
    }, {}),
  )
    .map(([id, revenue]) => ({
      id,
      name: db.accounts.find((a) => a.id === id)?.name ?? 'Unknown',
      revenue,
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)

  const open = deals.filter((o) => o.stage !== 'Won' && o.stage !== 'Lost')
  const forecast = Array.from({ length: 3 }, (_, i) => {
    const d = new Date(new Date().getFullYear(), new Date().getMonth() + i, 1)
    const key = `${d.getFullYear()}-${d.getMonth()}`
    const items = open.filter((o) => monthKey(o.closeDate) === key)
    return {
      month: d.toLocaleString('en-IN', { month: 'short' }),
      weighted: items.reduce((s, o) => s + (o.amount * o.probability) / 100, 0),
      pipeline: items.reduce((s, o) => s + o.amount, 0),
    }
  })

  const periodLeads = leads.filter((l) => inPeriod(l.createdAt))
  const leadSources = db.master.leadSources
    .map((source) => {
      const items = periodLeads.filter((l) => l.source === source)
      const converted = items.filter((l) => l.status === 'Converted').length
      return {
        source,
        total: items.length,
        converted,
        rate: items.length ? (converted / items.length) * 100 : 0,
      }
    })
    .sort((a, b) => b.total - a.total)

  // A lead that got to a later stage has passed through the earlier ones. Lost leads count once only.
  const reached = (statuses: string[]) =>
    periodLeads.filter((l) => statuses.includes(l.status)).length
  const funnel = [
    { stage: 'Leads', count: periodLeads.length },
    { stage: 'Contacted', count: reached(['Contacted', 'Qualified', 'Proposal', 'Converted']) },
    { stage: 'Qualified', count: reached(['Qualified', 'Proposal', 'Converted']) },
    { stage: 'Proposal', count: reached(['Proposal', 'Converted']) },
    { stage: 'Converted', count: reached(['Converted']) },
  ]

  const aging = OPEN_STAGES.map((stage) => {
    const ages = open
      .filter((o) => o.stage === stage)
      .map((o) => (Date.now() - new Date(o.createdAt).getTime()) / 86_400_000)
    return {
      stage,
      deals: ages.length,
      averageDays: ages.length ? Math.round(ages.reduce((s, a) => s + a, 0) / ages.length) : 0,
      over30: ages.filter((a) => a > 30).length,
    }
  })

  const monthAgo = Date.now() - 30 * 86_400_000
  const recentlyActive = new Set(
    db.activities
      .filter((a) => a.status === 'Completed' && new Date(a.dueAt).getTime() > monthAgo)
      .map((a) =>
        a.relatedType === 'opportunity'
          ? db.opportunities.find((o) => o.id === a.relatedId)?.accountId
          : a.relatedType === 'account'
            ? a.relatedId
            : undefined,
      ),
  )
  const visibleAccounts = db.accounts.filter((a) => ownerOk(a.ownerId))
  const engaged = visibleAccounts.filter((a) => recentlyActive.has(a.id)).length

  const ticketsInPeriod = db.tickets.filter((t) => inPeriod(t.createdAt))
  const ticketsByStatus = TICKET_STATUSES.map((status) => ({
    status,
    count: ticketsInPeriod.filter((t) => t.status === status).length,
  }))
  const ticketsByCategory = db.master.ticketCategories.map((category) => ({
    category,
    count: ticketsInPeriod.filter((t) => t.category === category).length,
  }))
  const resolvedTickets = ticketsInPeriod.filter((t) => t.resolvedAt)
  const avgResolutionDays = resolvedTickets.length
    ? resolvedTickets.reduce(
        (s, t) =>
          s + (new Date(t.resolvedAt!).getTime() - new Date(t.createdAt).getTime()) / 86_400_000,
        0,
      ) / resolvedTickets.length
    : 0

  return {
    kpis: kpisFor(from, to),
    previous: kpisFor(from - span - 1, from - 1),
    trend,
    pipeline,
    salespeople,
    revenueByTeam,
    wonReasons: reasonCounts(wonInPeriod),
    lostReasons: reasonCounts(lostInPeriod),
    winRate:
      wonInPeriod.length + lostInPeriod.length
        ? (wonInPeriod.length / (wonInPeriod.length + lostInPeriod.length)) * 100
        : 0,
    wonCount: wonInPeriod.length,
    lostCount: lostInPeriod.length,
    topCustomers,
    forecast,
    leadSources,
    funnel,
    aging,
    customerActivity: {
      total: visibleAccounts.length,
      engaged,
      retention: visibleAccounts.length ? (engaged / visibleAccounts.length) * 100 : 0,
    },
    ticketsByStatus,
    ticketsByCategory,
    avgResolutionDays,
    recentActivities: db.activities
      .filter(
        (a) =>
          activityOwnerOk(a.ownerId) &&
          a.status === 'Completed' &&
          new Date(a.dueAt).getTime() <= Date.now(),
      )
      .sort((a, b) => b.dueAt.localeCompare(a.dueAt))
      .slice(0, 6),
    upcoming: db.activities
      .filter(
        (a) =>
          activityOwnerOk(a.ownerId) &&
          a.status === 'Pending' &&
          new Date(a.dueAt).getTime() >= Date.now(),
      )
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
      .slice(0, 6),
  }
}

export type Analytics = ReturnType<typeof computeAnalytics>

export type LeadInput = Omit<Lead, 'id' | 'createdAt' | 'status'> & { status?: Lead['status'] }

export interface ConvertInput {
  accountMode: 'new' | 'existing'
  accountId?: string
  createDeal: boolean
  dealName: string
  dealAmount: number
  closeDate: string
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      respond(() => {
        const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
        // Same message for an unknown email and a wrong password, so accounts cannot be enumerated.
        if (!user || password !== 'demo1234' || user.status !== 'Active') {
          throw new ApiError('INVALID_CREDENTIALS', 'Email or password is incorrect.')
        }
        useSession.getState().setUser(user.id)
        tx((d) => audit(d, user, 'Signed in', 'Session', user.name))
        return user
      }),
    logout: () =>
      respond(() => {
        useSession.getState().setUser(null)
      }),
    forgotPassword: (email: string) =>
      respond(() => {
        void email
        return { ok: true }
      }),
    me: () => respond(() => currentUser()),
  },

  meta: () =>
    respond(() => {
      currentUser()
      return { users: db.users, teams: db.teams, master: db.master, org: db.org }
    }),

  search: (q: string) =>
    respond(() => {
      const user = currentUser()
      const term = q.trim().toLowerCase()
      if (term.length < 2) return []
      const owners = visibleOwners(user)
      const mine = (id: string) => !owners || owners.includes(id)
      const hit = (...values: string[]) => values.some((v) => v.toLowerCase().includes(term))
      const results: { type: string; id: string; title: string; subtitle: string; href: string }[] =
        []
      if (can(user.role, 'leads.view')) {
        db.leads
          .filter((l) => !l.archivedAt && mine(l.ownerId) && hit(l.name, l.company, l.email))
          .slice(0, 4)
          .forEach((l) =>
            results.push({
              type: 'Lead',
              id: l.id,
              title: l.name,
              subtitle: l.company,
              href: `/leads/${l.id}`,
            }),
          )
      }
      if (can(user.role, 'accounts.view')) {
        db.accounts
          .filter((a) => mine(a.ownerId) && hit(a.name))
          .slice(0, 3)
          .forEach((a) =>
            results.push({
              type: 'Account',
              id: a.id,
              title: a.name,
              subtitle: a.industry,
              href: `/accounts/${a.id}`,
            }),
          )
      }
      if (can(user.role, 'contacts.view')) {
        db.contacts
          .filter((c) => mine(c.ownerId) && hit(c.name, c.email))
          .slice(0, 3)
          .forEach((c) =>
            results.push({
              type: 'Contact',
              id: c.id,
              title: c.name,
              subtitle: c.designation,
              href: `/contacts/${c.id}`,
            }),
          )
      }
      if (can(user.role, 'deals.view')) {
        db.opportunities
          .filter((o) => mine(o.ownerId) && hit(o.name))
          .slice(0, 3)
          .forEach((o) =>
            results.push({
              type: 'Deal',
              id: o.id,
              title: o.name,
              subtitle: o.stage,
              href: `/opportunities?deal=${o.id}`,
            }),
          )
      }
      return results
    }),

  notifications: () =>
    respond(() => {
      const user = currentUser()
      const owners = user.role === 'super_admin' || user.role === 'viewer' ? null : [user.id]
      const mine = db.activities.filter(
        (a) => (!owners || owners.includes(a.ownerId)) && a.status === 'Pending',
      )
      const dayEnd = new Date()
      dayEnd.setHours(23, 59, 59, 999)
      return mine
        .filter((a) => new Date(a.dueAt) <= dayEnd)
        .sort((a, b) => b.dueAt.localeCompare(a.dueAt))
        .slice(0, 8)
    }),

  leads: {
    list: (params: ListParams) =>
      respond(() => {
        const user = requirePermission('leads.view')
        const owners = visibleOwners(user)
        const f = params.filters ?? {}
        const rows = db.leads.filter(
          (l) =>
            !l.archivedAt &&
            (!owners || owners.includes(l.ownerId)) &&
            matches(l.status, f.status) &&
            matches(l.source, f.source) &&
            matches(l.priority, f.priority) &&
            matches(l.ownerId, f.ownerId),
        )
        return page(rows, params, (l) => [l.name, l.company, l.email, l.phone, l.location])
      }),
    get: (id: string) =>
      respond(() => {
        const user = requirePermission('leads.view')
        const lead = db.leads.find((l) => l.id === id && !l.archivedAt)
        if (!lead) throw new ApiError('NOT_FOUND', 'This lead does not exist or was archived.')
        assertVisible(user, lead.ownerId)
        return lead
      }),
    duplicates: (email: string, phone: string, ignoreId?: string) =>
      respond(() => {
        requirePermission('leads.view')
        return duplicateLeads(email, phone, ignoreId).map((l) => ({
          id: l.id,
          name: l.name,
          company: l.company,
        }))
      }),
    create: (input: LeadInput) =>
      respond(() => {
        const user = requirePermission('leads.manage')
        return tx((d) => {
          const lead: Lead = {
            ...input,
            id: newId('l'),
            status: input.status ?? 'New',
            createdAt: now(),
          }
          d.leads.unshift(lead)
          audit(d, user, 'Created', 'Lead', lead.name)
          return lead
        })
      }),
    update: (id: string, input: Partial<Lead>) =>
      respond(() => {
        const user = requirePermission('leads.manage')
        return tx((d) => {
          const lead = d.leads.find((l) => l.id === id)
          if (!lead) throw new ApiError('NOT_FOUND', 'Lead not found.')
          assertVisible(user, lead.ownerId)
          if (lead.status === 'Converted')
            throw new ApiError('INVALID_STATE', 'A converted lead cannot be edited.')
          Object.assign(lead, input)
          audit(
            d,
            user,
            input.status ? `Status set to ${input.status}` : 'Updated',
            'Lead',
            lead.name,
          )
          return lead
        })
      }),
    assign: (id: string, ownerId: string) =>
      respond(() => {
        const user = requirePermission('leads.assign')
        return tx((d) => {
          const lead = d.leads.find((l) => l.id === id)
          const owner = d.users.find((u) => u.id === ownerId)
          if (!lead || !owner) throw new ApiError('NOT_FOUND', 'Lead or user not found.')
          lead.ownerId = ownerId
          audit(d, user, `Assigned to ${owner.name}`, 'Lead', lead.name)
          return lead
        })
      }),
    archive: (id: string) =>
      respond(() => {
        const user = requirePermission('leads.manage')
        tx((d) => {
          const lead = d.leads.find((l) => l.id === id)
          if (!lead) throw new ApiError('NOT_FOUND', 'Lead not found.')
          assertVisible(user, lead.ownerId)
          lead.archivedAt = now()
          audit(d, user, 'Archived', 'Lead', lead.name)
        })
      }),
    convert: (id: string, input: ConvertInput) =>
      respond(() => {
        const user = requirePermission('leads.manage')
        return tx((d) => {
          const lead = d.leads.find((l) => l.id === id)
          if (!lead) throw new ApiError('NOT_FOUND', 'Lead not found.')
          assertVisible(user, lead.ownerId)
          if (lead.status !== 'Qualified' && lead.status !== 'Proposal') {
            throw new ApiError('INVALID_STATE', 'Only a qualified lead can be converted.')
          }
          let accountId = input.accountId
          if (input.accountMode === 'new') {
            accountId = newId('a')
            const account: Account = {
              id: accountId,
              name: lead.company,
              industry: lead.industry,
              address: lead.location,
              website: '',
              gstin: '',
              ownerId: lead.ownerId,
              status: 'Active',
              createdAt: now(),
            }
            d.accounts.unshift(account)
          } else if (!d.accounts.some((a) => a.id === accountId)) {
            throw new ApiError('VALIDATION', 'Select an account to link.', {
              accountId: 'Required',
            })
          }
          let contact = d.contacts.find(
            (c) => c.accountId === accountId && c.email.toLowerCase() === lead.email.toLowerCase(),
          )
          if (!contact) {
            contact = {
              id: newId('c'),
              accountId: accountId!,
              name: lead.name,
              designation: '',
              phone: lead.phone,
              email: lead.email,
              preferredMethod: 'Phone',
              ownerId: lead.ownerId,
              createdAt: now(),
            }
            d.contacts.unshift(contact)
          }
          let opportunityId: string | undefined
          if (input.createDeal) {
            opportunityId = newId('o')
            d.opportunities.unshift({
              id: opportunityId,
              name: input.dealName,
              accountId: accountId!,
              contactId: contact.id,
              amount: input.dealAmount,
              closeDate: new Date(input.closeDate).toISOString(),
              probability: 20,
              stage: 'Discovery',
              ownerId: lead.ownerId,
              source: lead.source,
              competitor: '',
              notes: lead.requirement,
              nextAction: '',
              createdAt: now(),
              stageHistory: [{ from: null, to: 'Discovery', at: now(), byUserId: user.id }],
            })
          }
          lead.status = 'Converted'
          lead.nextFollowUp = null
          lead.convertedAccountId = accountId
          lead.convertedOpportunityId = opportunityId
          audit(d, user, 'Converted', 'Lead', lead.name)
          return { accountId: accountId!, opportunityId }
        })
      }),
    import: (rows: Record<string, string>[]) =>
      respond(() => {
        const user = requirePermission('leads.manage')
        return tx((d) => {
          let created = 0
          const skipped: { row: number; reason: string }[] = []
          rows.forEach((row, i) => {
            const name = row['Name'] ?? row['Lead Name']
            const email = row['Email'] ?? ''
            const phone = row['Phone'] ?? ''
            if (!name) return skipped.push({ row: i + 2, reason: 'Name is missing' })
            const dup = d.leads.some(
              (l) =>
                !l.archivedAt &&
                ((email && l.email.toLowerCase() === email.toLowerCase()) ||
                  (phone && l.phone === phone)),
            )
            if (dup) return skipped.push({ row: i + 2, reason: 'Duplicate email or phone' })
            d.leads.unshift({
              id: newId('l'),
              name,
              company: row['Company'] ?? '',
              phone,
              email,
              location: row['Location'] ?? '',
              industry: row['Industry'] ?? '',
              source: row['Source'] || row['Lead Source'] || 'Website',
              requirement: row['Requirement'] ?? '',
              estimatedValue: Number(row['Estimated Value']) || 0,
              ownerId: user.id,
              priority: 'Medium',
              status: 'New',
              createdAt: now(),
              nextFollowUp: null,
            })
            created++
          })
          audit(d, user, `Imported ${created} rows`, 'Lead', 'CSV import')
          return { created, skipped }
        })
      }),
  },

  accounts: {
    list: (params: ListParams) =>
      respond(() => {
        const user = requirePermission('accounts.view')
        const owners = visibleOwners(user)
        const f = params.filters ?? {}
        const rows = db.accounts.filter(
          (a) =>
            (!owners || owners.includes(a.ownerId)) &&
            matches(a.status, f.status) &&
            matches(a.industry, f.industry) &&
            matches(a.ownerId, f.ownerId),
        )
        return page(rows, params, (a) => [a.name, a.industry, a.address])
      }),
    get: (id: string) =>
      respond(() => {
        const user = requirePermission('accounts.view')
        const account = db.accounts.find((a) => a.id === id)
        if (!account) throw new ApiError('NOT_FOUND', 'This account does not exist.')
        assertVisible(user, account.ownerId)
        return {
          account,
          contacts: db.contacts.filter((c) => c.accountId === id),
          deals: can(user.role, 'deals.view')
            ? db.opportunities.filter((o) => o.accountId === id)
            : [],
          tickets: can(user.role, 'tickets.view')
            ? db.tickets.filter((t) => t.accountId === id)
            : [],
        }
      }),
    options: () =>
      respond(() => {
        const user = currentUser()
        const owners = visibleOwners(user)
        return db.accounts
          .filter((a) => !owners || owners.includes(a.ownerId))
          .map((a) => ({ value: a.id, label: a.name }))
      }),
    create: (input: Omit<Account, 'id' | 'createdAt'>) =>
      respond(() => {
        const user = requirePermission('accounts.manage')
        return tx((d) => {
          const account: Account = { ...input, id: newId('a'), createdAt: now() }
          d.accounts.unshift(account)
          audit(d, user, 'Created', 'Account', account.name)
          return account
        })
      }),
    update: (id: string, input: Partial<Account>) =>
      respond(() => {
        const user = requirePermission('accounts.manage')
        return tx((d) => {
          const account = d.accounts.find((a) => a.id === id)
          if (!account) throw new ApiError('NOT_FOUND', 'Account not found.')
          assertVisible(user, account.ownerId)
          Object.assign(account, input)
          audit(d, user, 'Updated', 'Account', account.name)
          return account
        })
      }),
  },

  contacts: {
    list: (params: ListParams) =>
      respond(() => {
        const user = requirePermission('contacts.view')
        const owners = visibleOwners(user)
        const f = params.filters ?? {}
        const rows = db.contacts
          .filter(
            (c) =>
              (!owners || owners.includes(c.ownerId)) &&
              matches(c.accountId, f.accountId) &&
              matches(c.preferredMethod, f.preferredMethod),
          )
          .map((c) => ({
            ...c,
            accountName: db.accounts.find((a) => a.id === c.accountId)?.name ?? '—',
          }))
        return page(rows, params, (c) => [c.name, c.email, c.phone, c.accountName, c.designation])
      }),
    get: (id: string) =>
      respond(() => {
        const user = requirePermission('contacts.view')
        const contact = db.contacts.find((c) => c.id === id)
        if (!contact) throw new ApiError('NOT_FOUND', 'This contact does not exist.')
        assertVisible(user, contact.ownerId)
        return { contact, account: db.accounts.find((a) => a.id === contact.accountId) ?? null }
      }),
    options: (accountId?: string) =>
      respond(() => {
        currentUser()
        return db.contacts
          .filter((c) => !accountId || c.accountId === accountId)
          .map((c) => ({ value: c.id, label: c.name }))
      }),
    create: (input: Omit<Contact, 'id' | 'createdAt'>) =>
      respond(() => {
        const user = requirePermission('contacts.manage')
        return tx((d) => {
          const contact: Contact = { ...input, id: newId('c'), createdAt: now() }
          d.contacts.unshift(contact)
          audit(d, user, 'Created', 'Contact', contact.name)
          return contact
        })
      }),
    update: (id: string, input: Partial<Contact>) =>
      respond(() => {
        const user = requirePermission('contacts.manage')
        return tx((d) => {
          const contact = d.contacts.find((c) => c.id === id)
          if (!contact) throw new ApiError('NOT_FOUND', 'Contact not found.')
          assertVisible(user, contact.ownerId)
          Object.assign(contact, input)
          audit(d, user, 'Updated', 'Contact', contact.name)
          return contact
        })
      }),
  },

  deals: {
    list: (params: ListParams) =>
      respond(() => {
        const user = requirePermission('deals.view')
        const owners = visibleOwners(user)
        const f = params.filters ?? {}
        const rows = db.opportunities
          .filter(
            (o) =>
              (!owners || owners.includes(o.ownerId)) &&
              matches(o.stage, f.stage) &&
              matches(o.ownerId, f.ownerId),
          )
          .map((o) => ({
            ...o,
            accountName: db.accounts.find((a) => a.id === o.accountId)?.name ?? '—',
          }))
        return page(rows, params, (o) => [o.name, o.accountName])
      }),
    get: (id: string) =>
      respond(() => {
        const user = requirePermission('deals.view')
        const deal = db.opportunities.find((o) => o.id === id)
        if (!deal) throw new ApiError('NOT_FOUND', 'This deal does not exist.')
        assertVisible(user, deal.ownerId)
        return {
          deal,
          account: db.accounts.find((a) => a.id === deal.accountId) ?? null,
          contact: db.contacts.find((c) => c.id === deal.contactId) ?? null,
        }
      }),
    create: (input: Omit<Opportunity, 'id' | 'createdAt' | 'stageHistory'>) =>
      respond(() => {
        const user = requirePermission('deals.manage')
        return tx((d) => {
          const deal: Opportunity = {
            ...input,
            id: newId('o'),
            createdAt: now(),
            stageHistory: [{ from: null, to: input.stage, at: now(), byUserId: user.id }],
          }
          d.opportunities.unshift(deal)
          audit(d, user, 'Created', 'Deal', deal.name)
          return deal
        })
      }),
    update: (id: string, input: Partial<Opportunity>) =>
      respond(() => {
        const user = requirePermission('deals.manage')
        return tx((d) => {
          const deal = d.opportunities.find((o) => o.id === id)
          if (!deal) throw new ApiError('NOT_FOUND', 'Deal not found.')
          assertVisible(user, deal.ownerId)
          Object.assign(deal, input)
          audit(d, user, 'Updated', 'Deal', deal.name)
          return deal
        })
      }),
    moveStage: (id: string, stage: DealStage, reason?: string) =>
      respond(() => {
        const user = requirePermission('deals.manage')
        return tx((d) => {
          const deal = d.opportunities.find((o) => o.id === id)
          if (!deal) throw new ApiError('NOT_FOUND', 'Deal not found.')
          assertVisible(user, deal.ownerId)
          if (!DEAL_STAGES.includes(stage)) throw new ApiError('VALIDATION', 'Unknown stage.')
          if (deal.stage === 'Won' || deal.stage === 'Lost') {
            throw new ApiError(
              'INVALID_STAGE_TRANSITION',
              `A deal marked ${deal.stage} cannot change stage.`,
            )
          }
          const closing = stage === 'Won' || stage === 'Lost'
          if (closing && !reason?.trim()) {
            throw new ApiError('VALIDATION', 'A reason is required to close a deal.', {
              reason: 'Required',
            })
          }
          deal.stageHistory.push({ from: deal.stage, to: stage, at: now(), byUserId: user.id })
          deal.stage = stage
          deal.probability = {
            Discovery: 20,
            'Requirement Confirmed': 40,
            'Proposal Sent': 60,
            Negotiation: 80,
            Won: 100,
            Lost: 0,
          }[stage]
          if (closing) {
            deal.closeReason = reason
            deal.closedAt = now()
          }
          audit(d, user, `Stage moved to ${stage}`, 'Deal', deal.name)
          return deal
        })
      }),
  },

  activities: {
    list: (params: ListParams) =>
      respond(() => {
        const user = requirePermission('activities.view')
        const owners = user.role === 'support_executive' ? [user.id] : visibleOwners(user)
        const f = params.filters ?? {}
        const rows = db.activities
          .filter(
            (a) =>
              (!owners || owners.includes(a.ownerId)) &&
              matches(a.type, f.type) &&
              matches(a.ownerId, f.ownerId) &&
              matches(activityDisplayStatus(a), f.status),
          )
          .map((a) => ({ ...a, displayStatus: activityDisplayStatus(a) }))
        return page(rows, params, (a) => [a.subject, a.relatedName])
      }),
    forRecord: (type: RelatedType, id: string) =>
      respond(() => {
        currentUser()
        return db.activities
          .filter((a) => {
            if (a.relatedType === type && a.relatedId === id) return true
            // An account's timeline also includes activity on its deals.
            if (type === 'account' && a.relatedType === 'opportunity') {
              return db.opportunities.find((o) => o.id === a.relatedId)?.accountId === id
            }
            return false
          })
          .sort((a, b) => b.dueAt.localeCompare(a.dueAt))
      }),
    create: (
      input: Omit<Activity, 'id' | 'createdAt' | 'status'> & { status?: Activity['status'] },
    ) =>
      respond(() => {
        const user = requirePermission('activities.manage')
        return tx((d) => {
          const activity: Activity = {
            ...input,
            id: newId('act'),
            status: input.status ?? (input.type === 'Note' ? 'Completed' : 'Pending'),
            createdAt: now(),
          }
          d.activities.unshift(activity)
          if (activity.relatedType === 'lead' && activity.status === 'Pending') {
            const lead = d.leads.find((l) => l.id === activity.relatedId)
            if (lead) lead.nextFollowUp = activity.dueAt
          }
          audit(d, user, `Logged ${activity.type.toLowerCase()}`, 'Activity', activity.subject)
          return activity
        })
      }),
    setStatus: (id: string, status: Activity['status']) =>
      respond(() => {
        const user = requirePermission('activities.manage')
        return tx((d) => {
          const activity = d.activities.find((a) => a.id === id)
          if (!activity) throw new ApiError('NOT_FOUND', 'Activity not found.')
          activity.status = status
          activity.completedAt = status === 'Completed' ? now() : undefined
          audit(d, user, `Marked ${status.toLowerCase()}`, 'Activity', activity.subject)
          return activity
        })
      }),
  },

  tickets: {
    list: (params: ListParams) =>
      respond(() => {
        const user = requirePermission('tickets.view')
        const f = params.filters ?? {}
        const onlyMine = user.role === 'support_executive'
        const rows = db.tickets
          .filter(
            (t) =>
              (!onlyMine || t.assigneeId === user.id) &&
              matches(t.status, f.status) &&
              matches(t.priority, f.priority) &&
              matches(t.category, f.category) &&
              matches(t.assigneeId, f.assigneeId),
          )
          .map((t) => ({
            ...t,
            accountName: db.accounts.find((a) => a.id === t.accountId)?.name ?? '—',
          }))
        return page(rows, params, (t) => [t.number, t.subject, t.accountName])
      }),
    get: (id: string) =>
      respond(() => {
        const user = requirePermission('tickets.view')
        const ticket = db.tickets.find((t) => t.id === id)
        if (!ticket) throw new ApiError('NOT_FOUND', 'This ticket does not exist.')
        if (user.role === 'support_executive' && ticket.assigneeId !== user.id) {
          throw new ApiError('FORBIDDEN', 'This ticket is assigned to someone else.')
        }
        return { ticket, account: db.accounts.find((a) => a.id === ticket.accountId) ?? null }
      }),
    create: (
      input: Omit<Ticket, 'id' | 'number' | 'createdAt' | 'responses' | 'resolution' | 'status'>,
    ) =>
      respond(() => {
        const user = requirePermission('tickets.manage')
        return tx((d) => {
          const highest = d.tickets.reduce(
            (max, t) => Math.max(max, Number(t.number.split('-')[1]) || 0),
            1000,
          )
          const ticket: Ticket = {
            ...input,
            id: newId('tk'),
            number: `TKT-${highest + 1}`,
            status: 'Open',
            resolution: '',
            responses: [],
            createdAt: now(),
          }
          d.tickets.unshift(ticket)
          audit(d, user, 'Created', 'Ticket', ticket.number)
          return ticket
        })
      }),
    update: (id: string, input: Partial<Ticket>) =>
      respond(() => {
        const user = requirePermission('tickets.manage')
        return tx((d) => {
          const ticket = d.tickets.find((t) => t.id === id)
          if (!ticket) throw new ApiError('NOT_FOUND', 'Ticket not found.')
          if (
            (input.status === 'Resolved' || input.status === 'Closed') &&
            !(input.resolution ?? ticket.resolution).trim()
          ) {
            throw new ApiError('VALIDATION', 'Add resolution notes before resolving.', {
              resolution: 'Required',
            })
          }
          Object.assign(ticket, input)
          if (input.status === 'Resolved' && !ticket.resolvedAt) ticket.resolvedAt = now()
          if (input.status && input.status !== 'Resolved' && input.status !== 'Closed')
            ticket.resolvedAt = undefined
          audit(
            d,
            user,
            input.status ? `Status set to ${input.status}` : 'Updated',
            'Ticket',
            ticket.number,
          )
          return ticket
        })
      }),
    respond: (id: string, message: string) =>
      respond(() => {
        const user = requirePermission('tickets.manage')
        return tx((d) => {
          const ticket = d.tickets.find((t) => t.id === id)
          if (!ticket) throw new ApiError('NOT_FOUND', 'Ticket not found.')
          ticket.responses.push({ id: newId('rsp'), byUserId: user.id, at: now(), message })
          audit(d, user, 'Added response', 'Ticket', ticket.number)
          return ticket
        })
      }),
  },

  analytics: (filters: AnalyticsFilters) =>
    respond(() => {
      const user = requirePermission('dashboard.view')
      return computeAnalytics(user, filters)
    }),

  admin: {
    createUser: (input: Omit<User, 'id'>) =>
      respond(() => {
        const user = requirePermission('users.manage')
        return tx((d) => {
          if (d.users.some((u) => u.email.toLowerCase() === input.email.toLowerCase())) {
            throw new ApiError('VALIDATION', 'A user with this email already exists.', {
              email: 'Already in use',
            })
          }
          const created: User = { ...input, id: newId('u') }
          d.users.push(created)
          audit(d, user, 'Created', 'User', created.name)
          return created
        })
      }),
    updateUser: (id: string, input: { role?: RoleKey; status?: User['status'] }) =>
      respond(() => {
        const user = requirePermission('users.manage')
        if (id === user.id)
          throw new ApiError('INVALID_STATE', 'You cannot change your own role or status.')
        return tx((d) => {
          const target = d.users.find((u) => u.id === id)
          if (!target) throw new ApiError('NOT_FOUND', 'User not found.')
          Object.assign(target, input)
          audit(
            d,
            user,
            input.role ? `Role set to ${input.role}` : `Status set to ${input.status}`,
            'User',
            target.name,
          )
          return target
        })
      }),
    auditLogs: (params: ListParams) =>
      respond(() => {
        requirePermission('audit.view')
        const rows = db.auditLogs.map((l) => ({
          ...l,
          userName: db.users.find((u) => u.id === l.userId)?.name ?? 'Unknown',
        }))
        return page(rows, params, (l) => [l.action, l.entityType, l.entityName, l.userName])
      }),
    updateOrg: (input: OrgSettings) =>
      respond(() => {
        const user = requirePermission('settings.manage')
        tx((d) => {
          d.org = input
          audit(d, user, 'Updated', 'Settings', 'Organization')
        })
      }),
    updateMaster: (key: keyof MasterData, values: string[]) =>
      respond(() => {
        const user = requirePermission('settings.manage')
        tx((d) => {
          d.master[key] = values
          audit(d, user, 'Updated', 'Master data', key)
        })
      }),
    resetDemo: () =>
      respond(() => {
        requirePermission('settings.manage')
        db = createSeed()
        save()
      }),
  },
}
