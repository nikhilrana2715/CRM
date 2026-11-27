import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  BarChart3,
  Bell,
  Building2,
  CalendarCheck,
  ChevronsLeft,
  ChevronsRight,
  CircleHelp,
  Handshake,
  Headset,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Search,
  Settings,
  ShieldCheck,
  TrendingUp,
  Users,
  UserPlus,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Dialog as RadixDialog, DropdownMenu as Menu, Popover } from 'radix-ui'
import { Suspense, useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { PageSkeleton, UserAvatar } from '@/components/shared/states'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/field'
import { Tooltip } from '@/components/ui/primitives'
import { activityDisplayStatus, api } from '@/lib/api'
import { LOGO_SRC, MARK_SRC } from '@/lib/brand'
import { useCan, useCurrentUser, useDebounced } from '@/lib/hooks'
import { ROLE_LABELS, type Permission } from '@/lib/permissions'
import { cn, formatDateTime } from '@/lib/utils'

const useShell = create<{ collapsed: boolean; toggle: () => void }>()(
  persist(
    (set) => ({ collapsed: false, toggle: () => set((s) => ({ collapsed: !s.collapsed })) }),
    { name: 'crm-shell' },
  ),
)

const NAV: {
  group: string
  items: { to: string; label: string; icon: LucideIcon; permission: Permission }[]
}[] = [
  {
    group: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard.view' },
    ],
  },
  {
    group: 'Customers',
    items: [
      { to: '/leads', label: 'Leads', icon: UserPlus, permission: 'leads.view' },
      { to: '/accounts', label: 'Accounts', icon: Building2, permission: 'accounts.view' },
      { to: '/contacts', label: 'Contacts', icon: Users, permission: 'contacts.view' },
    ],
  },
  {
    group: 'Sales',
    items: [
      { to: '/opportunities', label: 'Opportunities', icon: Handshake, permission: 'deals.view' },
      {
        to: '/activities',
        label: 'Activities',
        icon: CalendarCheck,
        permission: 'activities.view',
      },
      { to: '/sales', label: 'Sales', icon: TrendingUp, permission: 'sales.view' },
    ],
  },
  {
    group: 'Service & insights',
    items: [
      { to: '/support', label: 'Support', icon: Headset, permission: 'tickets.view' },
      { to: '/reports', label: 'Reports', icon: BarChart3, permission: 'reports.view' },
    ],
  },
  {
    group: 'Admin',
    items: [
      { to: '/users', label: 'Users & Roles', icon: ShieldCheck, permission: 'users.manage' },
      { to: '/audit-log', label: 'Audit Log', icon: ShieldCheck, permission: 'audit.view' },
      { to: '/settings', label: 'Settings', icon: Settings, permission: 'settings.manage' },
    ],
  },
]

function Brand({ collapsed }: { collapsed?: boolean }) {
  return (
    <div className={cn('flex h-16 items-center gap-3 px-4', collapsed && 'justify-center px-0')}>
      {collapsed ? (
        <img src={MARK_SRC} alt="MRS Bearings" className="w-10" />
      ) : (
        <>
          <img src={LOGO_SRC} alt="MRS Bearings" className="h-10 w-auto" />
          <span className="border-l border-line-strong pl-3 text-sm font-semibold text-ink-soft">
            CRM
          </span>
        </>
      )}
    </div>
  )
}

function NavItems({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const can = useCan()
  return (
    <nav aria-label="Main" className="flex flex-1 flex-col gap-4 overflow-y-auto px-2 pt-3 pb-4">
      {NAV.map((section) => {
        const items = section.items.filter((i) => can(i.permission))
        if (!items.length) return null
        return (
          <div key={section.group}>
            {!collapsed && (
              <p className="px-2 pb-1 text-xs font-medium text-ink-soft">{section.group}</p>
            )}
            <ul className="flex flex-col gap-0.5">
              {items.map((item) => {
                const link = (
                  <NavLink
                    to={item.to}
                    onClick={onNavigate}
                    aria-label={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex h-10 items-center gap-2 rounded-control px-2 text-base text-ink-soft hover:bg-surface-muted hover:text-ink',
                        collapsed && 'justify-center',
                        isActive &&
                          'bg-surface font-medium text-primary-ink shadow-card hover:bg-surface hover:text-primary-ink',
                      )
                    }
                  >
                    <item.icon className="size-4 shrink-0" aria-hidden />
                    {!collapsed && item.label}
                  </NavLink>
                )
                return (
                  <li key={item.to}>
                    {/* The span takes the tooltip's merged props, since NavLink's className is a function. */}
                    {collapsed ? (
                      <Tooltip content={item.label}>
                        <span className="block">{link}</span>
                      </Tooltip>
                    ) : (
                      link
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </nav>
  )
}

function GlobalSearch() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const term = useDebounced(q)
  const { data: results = [], isFetching } = useQuery({
    queryKey: ['search', term],
    queryFn: () => api.search(term),
    enabled: term.trim().length >= 2,
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (
        e.key === '/' &&
        !['INPUT', 'TEXTAREA'].includes(target.tagName) &&
        !target.isContentEditable
      ) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const go = (href: string) => {
    navigate(href)
    setQ('')
    setOpen(false)
    inputRef.current?.blur()
  }
  const show = open && term.trim().length >= 2

  return (
    <div className="relative w-full max-w-md">
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft"
        aria-hidden
      />
      <Input
        ref={inputRef}
        role="combobox"
        aria-expanded={show}
        aria-controls="global-search-results"
        aria-label="Search leads, accounts, contacts and deals"
        placeholder="Search records"
        className="pl-9"
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          setActive(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActive((i) => Math.min(i + 1, results.length - 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((i) => Math.max(i - 1, 0))
          } else if (e.key === 'Enter' && results[active]) go(results[active].href)
          else if (e.key === 'Escape') setOpen(false)
        }}
      />
      {show && (
        <ul
          id="global-search-results"
          role="listbox"
          aria-label="Search results"
          className="anim-pop absolute top-12 z-30 w-full overflow-hidden rounded-control border border-line bg-surface p-1 shadow-float"
        >
          {results.map((r, i) => (
            <li
              key={`${r.type}-${r.id}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={() => go(r.href)}
              onMouseEnter={() => setActive(i)}
              className={cn(
                'flex cursor-pointer items-center justify-between gap-2 rounded-chip px-2 py-2',
                i === active && 'bg-primary-tint',
              )}
            >
              <span className="min-w-0">
                <span className="block truncate text-base text-ink">{r.title}</span>
                <span className="block truncate text-xs text-ink-soft">{r.subtitle}</span>
              </span>
              <span className="text-xs text-ink-soft">{r.type}</span>
            </li>
          ))}
          {!results.length && (
            <li className="px-2 py-4 text-center text-sm text-ink-soft">
              {isFetching ? 'Searching…' : `No records match “${term}”.`}
            </li>
          )}
        </ul>
      )}
    </div>
  )
}

function Notifications() {
  const { data = [] } = useQuery({ queryKey: ['notifications'], queryFn: api.notifications })
  const navigate = useNavigate()
  const can = useCan()
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Notifications, ${data.length} due`}
          className="relative"
        >
          <Bell aria-hidden />
          {data.length > 0 && (
            <span className="tnum absolute top-1 right-1 flex size-4 items-center justify-center rounded-full bg-danger-strong text-xs text-on-primary">
              {data.length}
            </span>
          )}
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={4}
          className="anim-pop z-50 w-80 max-w-[calc(100vw-32px)] rounded-control border border-line bg-surface shadow-float"
        >
          <p className="border-b border-line px-4 py-2 text-base font-semibold">Due and overdue</p>
          {data.length === 0 && (
            <p className="px-4 py-6 text-center text-sm text-ink-soft">You're all caught up.</p>
          )}
          <ul className="max-h-80 overflow-y-auto">
            {data.map((a) => (
              <li key={a.id} className="border-b border-line px-4 py-2 last:border-0">
                <p className="text-sm text-ink">{a.subject}</p>
                <p className="mt-1 flex items-center gap-2 text-xs text-ink-soft">
                  <StatusBadge status={activityDisplayStatus(a)} />
                  {formatDateTime(a.dueAt)}
                </p>
              </li>
            ))}
          </ul>
          {can('activities.view') && (
            <div className="border-t border-line p-2">
              <Popover.Close asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  onClick={() => navigate('/activities')}
                >
                  View all activities
                </Button>
              </Popover.Close>
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

function UserMenu() {
  const { data: user } = useCurrentUser()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  if (!user) return null
  const logout = async () => {
    await api.auth.logout()
    queryClient.clear()
    navigate('/login')
  }
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <button
          aria-label={`Account menu for ${user.name}`}
          className="flex items-center gap-2 rounded-control p-1 hover:bg-surface-muted"
        >
          <UserAvatar name={user.name} />
          <span className="hidden min-w-0 text-left lg:block">
            <span className="block truncate text-sm font-medium text-ink">{user.name}</span>
            <span className="block truncate text-xs text-ink-soft">{ROLE_LABELS[user.role]}</span>
          </span>
        </button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={4}
          className="anim-pop z-50 min-w-52 rounded-control border border-line bg-surface p-1 shadow-float"
        >
          <div className="px-2 py-2">
            <p className="text-sm font-medium text-ink">{user.name}</p>
            <p className="text-xs text-ink-soft">{user.email}</p>
          </div>
          <Menu.Separator className="my-1 h-px bg-line" />
          <Menu.Item
            onSelect={logout}
            className="flex cursor-pointer items-center gap-2 rounded-chip px-2 py-2 text-base outline-none data-[highlighted]:bg-primary-tint"
          >
            <LogOut className="size-4" aria-hidden />
            Sign out
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}

function HelpDialog() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="ghost" size="icon" aria-label="Help" onClick={() => setOpen(true)}>
        <CircleHelp aria-hidden />
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Help"
        description="The usual path through the CRM."
      >
        <ol className="flex list-decimal flex-col gap-2 pl-4 text-base text-ink-soft">
          <li>Capture a lead and assign an owner. The form warns about duplicates.</li>
          <li>Log calls and schedule follow-ups from the lead's page.</li>
          <li>Qualify the lead, then convert it into an account, contact and deal.</li>
          <li>Move the deal through the pipeline. Won or Lost needs a reason.</li>
        </ol>
        <p className="mt-4 text-sm text-ink-soft">
          Keyboard: <kbd className="rounded-chip bg-surface-muted px-1 font-sans">/</kbd> jumps to
          search.
        </p>
      </Dialog>
    </>
  )
}

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}

export function AppShell() {
  const { collapsed, toggle } = useShell()
  const [mobileOpen, setMobileOpen] = useState(false)
  const online = useOnline()
  const location = useLocation()
  const mainRef = useRef<HTMLElement>(null)

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <div className="flex h-dvh overflow-hidden">
      <a
        href="#main"
        className="sr-only rounded-control bg-surface px-4 py-2 focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
      >
        Skip to content
      </a>

      <aside
        className={cn(
          'hidden shrink-0 flex-col border-r border-line bg-sidebar transition-[width] md:flex',
          collapsed ? 'w-16' : 'w-56',
        )}
      >
        <Brand collapsed={collapsed} />
        <NavItems collapsed={collapsed} />
        <div className={cn('border-t border-line p-2', collapsed && 'flex justify-center')}>
          <Button
            variant="ghost"
            size={collapsed ? 'icon' : 'sm'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            onClick={toggle}
            className={collapsed ? '' : 'w-full justify-start'}
          >
            {collapsed ? <ChevronsRight aria-hidden /> : <ChevronsLeft aria-hidden />}
            {!collapsed && 'Collapse'}
          </Button>
        </div>
      </aside>

      <RadixDialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <RadixDialog.Portal>
          <RadixDialog.Overlay className="anim-fade fixed inset-0 z-40 bg-ink/30 md:hidden" />
          <RadixDialog.Content className="anim-slide fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-sidebar md:hidden">
            <RadixDialog.Title className="sr-only">Main menu</RadixDialog.Title>
            <RadixDialog.Description className="sr-only">
              Navigate between CRM modules
            </RadixDialog.Description>
            <div className="flex items-center justify-between pr-2">
              <Brand />
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
              >
                <X aria-hidden />
              </Button>
            </div>
            <NavItems onNavigate={() => setMobileOpen(false)} />
          </RadixDialog.Content>
        </RadixDialog.Portal>
      </RadixDialog.Root>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-2 border-b border-line bg-app px-4 md:px-6">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Open menu"
            className="md:hidden"
            onClick={() => setMobileOpen(true)}
          >
            <MenuIcon aria-hidden />
          </Button>
          <GlobalSearch />
          <div className="ml-auto flex items-center gap-1">
            <Notifications />
            <HelpDialog />
            <UserMenu />
          </div>
        </header>
        {!online && (
          <p
            role="status"
            className="flex items-center gap-2 bg-warning-tint px-6 py-2 text-sm text-warning-ink"
          >
            <WifiOff className="size-4" aria-hidden />
            You're offline. Changes may not save until the connection returns.
          </p>
        )}
        <main
          id="main"
          ref={mainRef}
          tabIndex={-1}
          className="min-h-0 flex-1 overflow-y-auto p-4 outline-none md:p-6"
        >
          <div className="mx-auto flex max-w-screen-xl flex-col gap-6">
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  )
}
