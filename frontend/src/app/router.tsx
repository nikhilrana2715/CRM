import { lazy, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router-dom'
import { AppShell } from '@/components/layout/app-shell'
import { PageSkeleton } from '@/components/shared/states'
import { ForgotPasswordPage, LoginPage } from '@/features/auth/auth-pages'
import { ErrorPage, NotFoundPage, UnauthorizedPage } from '@/features/system/system-pages'
import { useCan, useCurrentUser } from '@/lib/hooks'
import type { Permission } from '@/lib/permissions'
import { useSession } from '@/lib/session'

function named<K extends string>(
  load: () => Promise<Record<K, ComponentType>>,
  name: K,
): LazyExoticComponent<ComponentType> {
  return lazy(() => load().then((m) => ({ default: m[name] })))
}

const leads = () => import('@/features/leads/leads-pages')
const customers = () => import('@/features/accounts/accounts-pages')
const deals = () => import('@/features/opportunities/opportunities-page')
const activities = () => import('@/features/activities/activities-page')
const support = () => import('@/features/support/support-page')
const insights = () => import('@/features/reports/insights-pages')
const dashboard = () => import('@/features/dashboard/dashboard-page')
const admin = () => import('@/features/admin/admin-pages')

const DashboardPage = named(dashboard, 'DashboardPage')
const LeadsPage = named(leads, 'LeadsPage')
const LeadDetailPage = named(leads, 'LeadDetailPage')
const AccountsPage = named(customers, 'AccountsPage')
const AccountDetailPage = named(customers, 'AccountDetailPage')
const ContactsPage = named(customers, 'ContactsPage')
const ContactDetailPage = named(customers, 'ContactDetailPage')
const OpportunitiesPage = named(deals, 'OpportunitiesPage')
const ActivitiesPage = named(activities, 'ActivitiesPage')
const SupportPage = named(support, 'SupportPage')
const SalesPage = named(insights, 'SalesPage')
const ReportsPage = named(insights, 'ReportsPage')
const UsersPage = named(admin, 'UsersPage')
const AuditLogPage = named(admin, 'AuditLogPage')
const SettingsPage = named(admin, 'SettingsPage')

function RequireAuth() {
  const userId = useSession((s) => s.userId)
  const location = useLocation()
  const me = useCurrentUser()
  if (!userId || me.isError)
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (me.isLoading)
    return (
      <div className="p-6">
        <PageSkeleton />
      </div>
    )
  return <Outlet />
}

function Guard({ permission, children }: { permission: Permission; children: ReactNode }) {
  const can = useCan()
  return can(permission) ? children : <UnauthorizedPage />
}

const guarded = (permission: Permission, Page: ComponentType) => (
  <Guard permission={permission}>
    <Page />
  </Guard>
)

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage />, errorElement: <ErrorPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage />, errorElement: <ErrorPage /> },
  {
    element: <RequireAuth />,
    errorElement: <ErrorPage />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          { path: 'dashboard', element: guarded('dashboard.view', DashboardPage) },
          { path: 'leads', element: guarded('leads.view', LeadsPage) },
          { path: 'leads/:id', element: guarded('leads.view', LeadDetailPage) },
          { path: 'accounts', element: guarded('accounts.view', AccountsPage) },
          { path: 'accounts/:id', element: guarded('accounts.view', AccountDetailPage) },
          { path: 'contacts', element: guarded('contacts.view', ContactsPage) },
          { path: 'contacts/:id', element: guarded('contacts.view', ContactDetailPage) },
          { path: 'opportunities', element: guarded('deals.view', OpportunitiesPage) },
          { path: 'activities', element: guarded('activities.view', ActivitiesPage) },
          { path: 'sales', element: guarded('sales.view', SalesPage) },
          { path: 'support', element: guarded('tickets.view', SupportPage) },
          { path: 'reports', element: guarded('reports.view', ReportsPage) },
          { path: 'users', element: guarded('users.manage', UsersPage) },
          { path: 'audit-log', element: guarded('audit.view', AuditLogPage) },
          { path: 'settings', element: guarded('settings.manage', SettingsPage) },
          { path: 'unauthorized', element: <UnauthorizedPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
])
