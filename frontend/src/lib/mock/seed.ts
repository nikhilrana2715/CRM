import type {
  Account,
  Activity,
  ActivityType,
  AuditLog,
  Contact,
  DealStage,
  Lead,
  LeadStatus,
  MasterData,
  Opportunity,
  OrgSettings,
  Priority,
  StageChange,
  Team,
  Ticket,
  TicketStatus,
  User,
} from '@/types'
import { COMPANY_NAME } from '@/lib/brand'
import { daysFromNow } from '@/lib/utils'

/** Fictional demo data. Seeded PRNG, so that every first run gives the same records. */
function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

export interface Database {
  version: number
  users: User[]
  teams: Team[]
  leads: Lead[]
  accounts: Account[]
  contacts: Contact[]
  opportunities: Opportunity[]
  activities: Activity[]
  tickets: Ticket[]
  auditLogs: AuditLog[]
  org: OrgSettings
  master: MasterData
  stages: string[]
}

export const DB_VERSION = 2

export function createSeed(): Database {
  const r = rng(20261107)
  const pick = <T>(items: readonly T[]) => items[Math.floor(r() * items.length)]
  const between = (a: number, b: number) => Math.floor(a + r() * (b - a + 1))

  const teams: Team[] = [
    { id: 't1', name: 'North Sales', managerId: 'u3' },
    { id: 't2', name: 'West Sales', managerId: 'u4' },
    { id: 't3', name: 'Support', managerId: 'u2' },
  ]

  const users: User[] = [
    {
      id: 'u1',
      name: 'Aarav Mehta',
      email: 'admin@mrsbearings.example',
      title: 'System Administrator',
      role: 'super_admin',
      teamId: null,
      status: 'Active',
      monthlyTarget: 0,
    },
    {
      id: 'u2',
      name: 'Shilpa Gohil',
      email: 'shilpa.gohil@mrsbearings.example',
      title: 'CRM Manager',
      role: 'crm_manager',
      teamId: 't3',
      status: 'Active',
      monthlyTarget: 0,
    },
    {
      id: 'u3',
      name: 'Rohan Kapoor',
      email: 'sales.manager@mrsbearings.example',
      title: 'Sales Manager, North',
      role: 'sales_manager',
      teamId: 't1',
      status: 'Active',
      monthlyTarget: 0,
    },
    {
      id: 'u4',
      name: 'Sana Sheikh',
      email: 'sana.sheikh@mrsbearings.example',
      title: 'Sales Manager, West',
      role: 'sales_manager',
      teamId: 't2',
      status: 'Active',
      monthlyTarget: 0,
    },
    {
      id: 'u5',
      name: 'Kabir Singh',
      email: 'sales@mrsbearings.example',
      title: 'Sales Executive',
      role: 'sales_executive',
      teamId: 't1',
      status: 'Active',
      monthlyTarget: 3000000,
    },
    {
      id: 'u6',
      name: 'Ishita Rao',
      email: 'ishita.rao@mrsbearings.example',
      title: 'Sales Executive',
      role: 'sales_executive',
      teamId: 't1',
      status: 'Active',
      monthlyTarget: 2500000,
    },
    {
      id: 'u7',
      name: 'Dev Patel',
      email: 'dev.patel@mrsbearings.example',
      title: 'Sales Executive',
      role: 'sales_executive',
      teamId: 't2',
      status: 'Active',
      monthlyTarget: 2800000,
    },
    {
      id: 'u8',
      name: 'Tara Joshi',
      email: 'tara.joshi@mrsbearings.example',
      title: 'Sales Executive',
      role: 'sales_executive',
      teamId: 't2',
      status: 'Active',
      monthlyTarget: 2200000,
    },
    {
      id: 'u9',
      name: 'Neil Fernandes',
      email: 'support@mrsbearings.example',
      title: 'Support Executive',
      role: 'support_executive',
      teamId: 't3',
      status: 'Active',
      monthlyTarget: 0,
    },
    {
      id: 'u10',
      name: 'Pooja Iyer',
      email: 'pooja.iyer@mrsbearings.example',
      title: 'Support Executive',
      role: 'support_executive',
      teamId: 't3',
      status: 'Active',
      monthlyTarget: 0,
    },
    {
      id: 'u11',
      name: 'Vikram Bose',
      email: 'viewer@mrsbearings.example',
      title: 'Director',
      role: 'viewer',
      teamId: null,
      status: 'Active',
      monthlyTarget: 0,
    },
  ]
  const sellers = ['u5', 'u6', 'u7', 'u8']
  const support = ['u9', 'u10']

  const master: MasterData = {
    leadSources: ['Website', 'Referral', 'Trade Show', 'Cold Call', 'LinkedIn', 'Dealer'],
    industries: [
      'Automotive',
      'Agricultural Machinery',
      'Electric Motors',
      'Textile Machinery',
      'Mining & Cement',
      'Railways',
      'Steel & Heavy Engineering',
    ],
    regions: ['Delhi NCR', 'Mumbai', 'Pune', 'Jaipur', 'Ahmedabad', 'Chandigarh', 'Lucknow'],
    ticketCategories: ['Billing', 'Product Quality', 'Technical Support', 'Delivery', 'Documentation'],
  }

  const first = [
    'Ananya',
    'Arjun',
    'Diya',
    'Farhan',
    'Gauri',
    'Harsh',
    'Jaya',
    'Karan',
    'Lata',
    'Manav',
    'Nisha',
    'Om',
    'Priya',
    'Rahul',
    'Simran',
    'Tanvi',
    'Uday',
    'Veda',
    'Yash',
    'Zoya',
  ]
  const last = [
    'Agarwal',
    'Bhatt',
    'Chopra',
    'Das',
    'Gill',
    'Hegde',
    'Jain',
    'Khan',
    'Malhotra',
    'Pillai',
    'Reddy',
    'Saxena',
    'Tiwari',
    'Verma',
  ]
  const prefix = [
    'Northwind',
    'Lotus',
    'Saffron',
    'Banyan',
    'Indus',
    'Monsoon',
    'Peepal',
    'Vertex',
    'Kaveri',
    'Aravali',
    'Coral',
    'Evergreen',
    'Marigold',
    'Silverline',
    'Tulsi',
    'Zenith',
  ]
  const suffix = [
    'Auto Components',
    'Motors',
    'Agro Equipment',
    'Textile Machinery',
    'Engineering',
    'Steel',
    'Pumps',
    'Gears',
    'Cement',
    'Tractors',
  ]
  const requirements = [
    'Deep groove ball bearings for motor line',
    'Taper roller bearings, annual rate contract',
    'Bulk order enquiry',
    'Dealership enquiry',
    'Spherical roller bearings for crusher',
    'Cylindrical roller bearings for gearbox',
    'Needle roller bearings, sample trial',
    'Custom bearing development',
  ]

  const person = () => `${pick(first)} ${pick(last)}`
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, '.')
  const phone = (i: number) => `+91 90000 ${String(10000 + i).slice(-5)}`
  let phoneNo = 100

  const accounts: Account[] = Array.from({ length: 24 }, (_, i) => {
    const name = `${prefix[i % prefix.length]} ${suffix[(i * 3) % suffix.length]}`
    return {
      id: `a${i + 1}`,
      name,
      industry: pick(master.industries),
      address: `${between(10, 240)}, Industrial Area, ${pick(master.regions)}`,
      website: `https://${slug(name).replace(/\./g, '')}.example`,
      gstin: '',
      ownerId: pick(sellers),
      status: i % 7 === 6 ? 'Inactive' : i % 4 === 3 ? 'Prospect' : 'Active',
      createdAt: daysFromNow(-between(60, 420)),
    }
  })

  const contacts: Contact[] = accounts.flatMap((a, i) =>
    Array.from({ length: 1 + (i % 3) }, (_, j) => {
      const name = person()
      return {
        id: `c${i + 1}_${j + 1}`,
        accountId: a.id,
        name,
        designation: pick([
          'Purchase Head',
          'Director',
          'Maintenance Manager',
          'Plant Head',
          'Design Engineer',
          'Finance Controller',
        ]),
        phone: phone(phoneNo++),
        email: `${slug(name)}@${slug(a.name).replace(/\./g, '')}.example`,
        preferredMethod: pick(['Phone', 'Email', 'WhatsApp', 'In person'] as const),
        ownerId: a.ownerId,
        createdAt: a.createdAt,
      }
    }),
  )

  const statusPool: LeadStatus[] = [
    'New',
    'New',
    'New',
    'Contacted',
    'Contacted',
    'Qualified',
    'Qualified',
    'Proposal',
    'Converted',
    'Converted',
    'Lost',
  ]
  const leads: Lead[] = Array.from({ length: 86 }, (_, i) => {
    const name = person()
    const company = `${pick(prefix)} ${pick(suffix)}`
    const status = pick(statusPool)
    const open = status !== 'Converted' && status !== 'Lost'
    return {
      id: `l${i + 1}`,
      name,
      company,
      phone: phone(phoneNo++),
      email: `${slug(name)}@${slug(company).replace(/\./g, '')}.example`,
      location: pick(master.regions),
      industry: pick(master.industries),
      source: pick(master.leadSources),
      requirement: pick(requirements),
      estimatedValue: between(5, 90) * 25000,
      ownerId: pick(sellers),
      priority: pick(['Low', 'Medium', 'Medium', 'High'] as Priority[]),
      status,
      createdAt: daysFromNow(-between(0, 170)),
      nextFollowUp: open ? daysFromNow(between(-4, 14)) : null,
      disqualifyReason:
        status === 'Lost' ? pick(['No budget', 'Chose a competitor', 'Not a fit']) : undefined,
    }
  })

  const stagePool: DealStage[] = [
    'Discovery',
    'Discovery',
    'Requirement Confirmed',
    'Requirement Confirmed',
    'Proposal Sent',
    'Proposal Sent',
    'Negotiation',
    'Won',
    'Won',
    'Won',
    'Lost',
  ]
  const probabilityFor: Record<DealStage, number> = {
    Discovery: 20,
    'Requirement Confirmed': 40,
    'Proposal Sent': 60,
    Negotiation: 80,
    Won: 100,
    Lost: 0,
  }
  const opportunities: Opportunity[] = Array.from({ length: 58 }, (_, i) => {
    const account = pick(accounts)
    const stage = pick(stagePool)
    const closed = stage === 'Won' || stage === 'Lost'
    const closedOffset = -between(1, 175)
    const created = closed ? closedOffset - between(15, 60) : -between(5, 90)
    const contact = contacts.find((c) => c.accountId === account.id)
    const history: StageChange[] = [
      { from: null, to: 'Discovery', at: daysFromNow(created), byUserId: account.ownerId },
    ]
    if (stage !== 'Discovery') {
      history.push({
        from: 'Discovery',
        to: stage,
        at: closed ? daysFromNow(closedOffset) : daysFromNow(created + 4),
        byUserId: account.ownerId,
      })
    }
    return {
      id: `o${i + 1}`,
      name: `${account.name} - ${pick(['Annual rate contract', 'Bulk supply order', 'Repeat order', 'New application', 'Sample trial'])}`,
      accountId: account.id,
      contactId: contact?.id ?? null,
      amount: between(8, 120) * 25000,
      closeDate: closed ? daysFromNow(closedOffset) : daysFromNow(between(3, 75)),
      probability: probabilityFor[stage],
      stage,
      ownerId: account.ownerId,
      source: pick(master.leadSources),
      competitor: pick(['', '', 'Imported brand', 'Regional distributor']),
      notes: '',
      nextAction: closed
        ? ''
        : pick([
            'Share revised quote',
            'Send samples for trial',
            'Confirm decision maker',
            'Send rate contract draft',
          ]),
      closeReason:
        stage === 'Won'
          ? pick(['Best fit', 'Price', 'Relationship'])
          : stage === 'Lost'
            ? pick(['Price', 'Chose a competitor', 'No decision'])
            : undefined,
      closedAt: closed ? daysFromNow(closedOffset) : undefined,
      createdAt: daysFromNow(created),
      stageHistory: history,
    }
  })

  const verbs: Record<ActivityType, string[]> = {
    Call: ['Discuss requirement with', 'Follow-up call with', 'Pricing call with'],
    Email: ['Send proposal to', 'Share brochure with', 'Email contract to'],
    Meeting: ['Technical presentation for', 'On-site meeting with', 'Review meeting with'],
    Task: ['Prepare quote for', 'Update records of', 'Collect documents from'],
    Note: ['Call summary for', 'Requirement notes for', 'Feedback from'],
  }
  const activities: Activity[] = Array.from({ length: 90 }, (_, i) => {
    const type = pick(['Call', 'Call', 'Email', 'Meeting', 'Task', 'Note'] as ActivityType[])
    const useLead = r() < 0.55
    const lead = pick(leads)
    const deal = pick(opportunities)
    // A note records something that already happened, so it is never dated in the future.
    const offset = type === 'Note' ? between(-40, -1) : between(-40, 21)
    const past = offset < 0
    const status: Activity['status'] =
      type === 'Note'
        ? 'Completed'
        : past
          ? r() < 0.78
            ? 'Completed'
            : r() < 0.9
              ? 'Pending'
              : 'Cancelled'
          : 'Pending'
    const relatedName = useLead ? lead.company : deal.name
    return {
      id: `act${i + 1}`,
      type,
      subject: `${pick(verbs[type])} ${useLead ? lead.name : deal.name.split(' - ')[0]}`,
      details: '',
      dueAt: daysFromNow(offset),
      priority: pick(['Low', 'Medium', 'Medium', 'High'] as Priority[]),
      status,
      ownerId: useLead ? lead.ownerId : deal.ownerId,
      relatedType: useLead ? 'lead' : 'opportunity',
      relatedId: useLead ? lead.id : deal.id,
      relatedName,
      createdAt: daysFromNow(offset - 3),
      completedAt: status === 'Completed' ? daysFromNow(offset) : undefined,
    }
  })

  const ticketPool: TicketStatus[] = [
    'Open',
    'Open',
    'In Progress',
    'In Progress',
    'Waiting',
    'Resolved',
    'Resolved',
    'Closed',
    'Closed',
  ]
  const subjects = [
    'Invoice amount mismatch',
    'Bearing noise after installation',
    'Delayed delivery of order',
    'Wrong bearing size supplied',
    'Test certificate needed',
    'Duplicate billing entry',
    'Early bearing failure report',
    'Packaging damage in transit',
  ]
  const tickets: Ticket[] = Array.from({ length: 34 }, (_, i) => {
    const account = pick(accounts)
    const status = pick(ticketPool)
    const created = -between(1, 60)
    const done = status === 'Resolved' || status === 'Closed'
    return {
      id: `tk${i + 1}`,
      number: `TKT-${String(1001 + i)}`,
      accountId: account.id,
      contactId: contacts.find((c) => c.accountId === account.id)?.id ?? null,
      subject: pick(subjects),
      category: pick(master.ticketCategories),
      description:
        'Customer reported this through the support line. Details are in the response history.',
      priority: pick(['Low', 'Medium', 'Medium', 'High'] as Priority[]),
      status,
      assigneeId: pick(support),
      dueAt: daysFromNow(created + between(2, 7)),
      createdAt: daysFromNow(created),
      resolvedAt: done ? daysFromNow(created + between(1, 5)) : undefined,
      resolution: done ? 'Issue fixed and confirmed with the customer.' : '',
      responses: [],
    }
  })

  return {
    version: DB_VERSION,
    users,
    teams,
    leads,
    accounts,
    contacts,
    opportunities,
    activities,
    tickets,
    auditLogs: [],
    org: {
      name: COMPANY_NAME,
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      fiscalYearStart: 'April',
    },
    master,
    stages: ['Discovery', 'Requirement Confirmed', 'Proposal Sent', 'Negotiation', 'Won', 'Lost'],
  }
}
