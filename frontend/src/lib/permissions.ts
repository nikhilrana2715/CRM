import type { RoleKey } from '@/types'

export type Permission =
  | 'dashboard.view'
  | 'leads.view'
  | 'leads.manage'
  | 'leads.assign'
  | 'accounts.view'
  | 'accounts.manage'
  | 'contacts.view'
  | 'contacts.manage'
  | 'deals.view'
  | 'deals.manage'
  | 'activities.view'
  | 'activities.manage'
  | 'sales.view'
  | 'tickets.view'
  | 'tickets.manage'
  | 'reports.view'
  | 'users.manage'
  | 'settings.manage'
  | 'audit.view'

export const ROLE_LABELS: Record<RoleKey, string> = {
  super_admin: 'Super Admin',
  crm_manager: 'CRM Manager',
  sales_manager: 'Sales Manager',
  sales_executive: 'Sales Executive',
  support_executive: 'Support Executive',
  viewer: 'Viewer / Management',
}

const CRM_CORE: Permission[] = [
  'dashboard.view',
  'leads.view',
  'leads.manage',
  'accounts.view',
  'accounts.manage',
  'contacts.view',
  'contacts.manage',
  'deals.view',
  'deals.manage',
  'activities.view',
  'activities.manage',
]

export const PERMISSION_GROUPS: { label: string; items: { key: Permission; label: string }[] }[] = [
  { label: 'Overview', items: [{ key: 'dashboard.view', label: 'View dashboard' }] },
  {
    label: 'Leads',
    items: [
      { key: 'leads.view', label: 'View leads' },
      { key: 'leads.manage', label: 'Create and edit leads' },
      { key: 'leads.assign', label: 'Assign leads' },
    ],
  },
  {
    label: 'Customers',
    items: [
      { key: 'accounts.view', label: 'View accounts' },
      { key: 'accounts.manage', label: 'Manage accounts' },
      { key: 'contacts.view', label: 'View contacts' },
      { key: 'contacts.manage', label: 'Manage contacts' },
    ],
  },
  {
    label: 'Sales',
    items: [
      { key: 'deals.view', label: 'View deals' },
      { key: 'deals.manage', label: 'Manage deals' },
      { key: 'activities.view', label: 'View activities' },
      { key: 'activities.manage', label: 'Manage activities' },
      { key: 'sales.view', label: 'View sales' },
    ],
  },
  {
    label: 'Support',
    items: [
      { key: 'tickets.view', label: 'View tickets' },
      { key: 'tickets.manage', label: 'Manage tickets' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { key: 'reports.view', label: 'View reports' },
      { key: 'users.manage', label: 'Manage users and roles' },
      { key: 'settings.manage', label: 'Manage settings' },
      { key: 'audit.view', label: 'View audit log' },
    ],
  },
]

const ALL = PERMISSION_GROUPS.flatMap((g) => g.items.map((i) => i.key))

export const ROLE_PERMISSIONS: Record<RoleKey, Permission[]> = {
  super_admin: ALL,
  crm_manager: [
    ...CRM_CORE,
    'leads.assign',
    'sales.view',
    'tickets.view',
    'tickets.manage',
    'reports.view',
    'audit.view',
  ],
  sales_manager: [...CRM_CORE, 'leads.assign', 'sales.view', 'reports.view'],
  sales_executive: CRM_CORE,
  support_executive: [
    'dashboard.view',
    'accounts.view',
    'contacts.view',
    'activities.view',
    'activities.manage',
    'tickets.view',
    'tickets.manage',
  ],
  viewer: ['dashboard.view', 'sales.view', 'reports.view'],
}

/**
 * Drives the UI only. Hiding a menu is not security (roadmap section 2), so the real backend must
 * repeat this check on every protected API. The mock API already does, to surface those paths.
 */
export function can(role: RoleKey | undefined, permission: Permission) {
  return !!role && ROLE_PERMISSIONS[role].includes(permission)
}
