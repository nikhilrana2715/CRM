export type RoleKey =
  | 'super_admin'
  | 'crm_manager'
  | 'sales_manager'
  | 'sales_executive'
  | 'support_executive'
  | 'viewer'

export interface Team {
  id: string
  name: string
  managerId: string
}

export interface User {
  id: string
  name: string
  email: string
  title: string
  role: RoleKey
  teamId: string | null
  status: 'Active' | 'Inactive'
  monthlyTarget: number
}

export const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Converted',
  'Lost',
] as const
export type LeadStatus = (typeof LEAD_STATUSES)[number]

export const PRIORITIES = ['Low', 'Medium', 'High'] as const
export type Priority = (typeof PRIORITIES)[number]

export interface Lead {
  id: string
  name: string
  company: string
  phone: string
  email: string
  location: string
  industry: string
  source: string
  requirement: string
  estimatedValue: number
  ownerId: string
  priority: Priority
  status: LeadStatus
  createdAt: string
  nextFollowUp: string | null
  convertedAccountId?: string
  convertedOpportunityId?: string
  disqualifyReason?: string
  archivedAt?: string
}

export interface Account {
  id: string
  name: string
  industry: string
  address: string
  website: string
  gstin: string
  ownerId: string
  status: 'Active' | 'Prospect' | 'Inactive'
  createdAt: string
}

export const CONTACT_METHODS = ['Phone', 'Email', 'WhatsApp', 'In person'] as const

export interface Contact {
  id: string
  accountId: string
  name: string
  designation: string
  phone: string
  email: string
  preferredMethod: (typeof CONTACT_METHODS)[number]
  ownerId: string
  createdAt: string
}

export const OPEN_STAGES = [
  'Discovery',
  'Requirement Confirmed',
  'Proposal Sent',
  'Negotiation',
] as const
export const DEAL_STAGES = [...OPEN_STAGES, 'Won', 'Lost'] as const
export type DealStage = (typeof DEAL_STAGES)[number]

export interface StageChange {
  from: DealStage | null
  to: DealStage
  at: string
  byUserId: string
}

export interface Opportunity {
  id: string
  name: string
  accountId: string
  contactId: string | null
  amount: number
  closeDate: string
  probability: number
  stage: DealStage
  ownerId: string
  source: string
  competitor: string
  notes: string
  nextAction: string
  closeReason?: string
  closedAt?: string
  createdAt: string
  stageHistory: StageChange[]
}

export const ACTIVITY_TYPES = ['Call', 'Email', 'Meeting', 'Task', 'Note'] as const
export type ActivityType = (typeof ACTIVITY_TYPES)[number]
export type ActivityStatus = 'Pending' | 'Completed' | 'Cancelled'
/** Overdue is derived from a pending activity's due date. It is never stored. */
export type ActivityDisplayStatus = ActivityStatus | 'Overdue'
export type RelatedType = 'lead' | 'account' | 'contact' | 'opportunity'

export interface Activity {
  id: string
  type: ActivityType
  subject: string
  details: string
  dueAt: string
  priority: Priority
  status: ActivityStatus
  ownerId: string
  relatedType: RelatedType
  relatedId: string
  relatedName: string
  createdAt: string
  completedAt?: string
}

export const TICKET_STATUSES = ['Open', 'In Progress', 'Waiting', 'Resolved', 'Closed'] as const
export type TicketStatus = (typeof TICKET_STATUSES)[number]

export interface TicketResponse {
  id: string
  byUserId: string
  at: string
  message: string
}

export interface Ticket {
  id: string
  number: string
  accountId: string
  contactId: string | null
  subject: string
  category: string
  description: string
  priority: Priority
  status: TicketStatus
  assigneeId: string
  dueAt: string
  createdAt: string
  resolvedAt?: string
  resolution: string
  responses: TicketResponse[]
}

export interface AuditLog {
  id: string
  userId: string
  action: string
  entityType: string
  entityName: string
  at: string
}

export interface OrgSettings {
  name: string
  timezone: string
  currency: string
  fiscalYearStart: string
}

export interface MasterData {
  leadSources: string[]
  industries: string[]
  regions: string[]
  ticketCategories: string[]
}

export interface ListParams {
  page?: number
  pageSize?: number
  sortBy?: string
  sortDir?: 'asc' | 'desc'
  q?: string
  filters?: Record<string, string | undefined>
}

export interface Paged<T> {
  data: T[]
  meta: { page: number; pageSize: number; total: number; totalPages: number }
}
