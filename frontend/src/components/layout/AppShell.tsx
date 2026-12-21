import {
  BarChart3,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Table2,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { useCurrentUser, useAuth } from '@/auth/context'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { Mono } from '@/components/ui/misc'
import { initials } from '@/lib/format'
import type { User } from '@/lib/types'
import { cn } from '@/lib/utils'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

const NAV: Record<User['role'], NavItem[]> = {
  STUDENT: [
    { to: '/student', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/student/assignments', label: 'Assignments', icon: ClipboardList },
    { to: '/student/group', label: 'My group', icon: UsersRound },
  ],
  ADMIN: [
    { to: '/professor', label: 'Overview', icon: BarChart3, end: true },
    { to: '/professor/assignments', label: 'Assignments', icon: ClipboardList },
    { to: '/professor/tracking', label: 'Submission tracking', icon: Table2 },
  ],
}

function RoleBadge({ role }: { role: User['role'] }) {
  return role === 'ADMIN' ? (
    <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-medium text-white">Professor</span>
  ) : (
    <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-indigo-600/15 ring-inset">
      Student
    </span>
  )
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const user = useCurrentUser()
  const { logout } = useAuth()
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 px-4 pt-5 pb-6">
        <Logo />
        <RoleBadge role={user.role} />
      </div>
      <nav className="flex-1 px-3" aria-label="Main">
        <ul className="space-y-0.5">
          {NAV[user.role].map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                    isActive ? 'bg-slate-100 text-ink' : 'text-slate-600 hover:bg-slate-50 hover:text-ink',
                  )
                }
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="border-t border-line p-3">
        <div className="flex items-center gap-2.5 px-1.5 py-1">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
            {initials(user.fullName)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{user.fullName}</p>
            {user.studentCode ? (
              <Mono className="text-xs text-muted">{user.studentCode}</Mono>
            ) : (
              <p className="truncate text-xs text-muted">{user.email}</p>
            )}
          </div>
          <Button variant="ghost" size="icon" onClick={logout} aria-label="Sign out" title="Sign out">
            <LogOut />
          </Button>
        </div>
      </div>
    </div>
  )
}

export function AppShell() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()
  const user = useCurrentUser()
  const current = NAV[user.role].find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
  )

  return (
    <div className="min-h-dvh lg:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-line bg-white lg:block">
        <SidebarContent />
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur lg:hidden">
        <DialogPrimitive.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
          <DialogPrimitive.Trigger asChild>
            <Button variant="ghost" size="icon" aria-label="Open navigation">
              <Menu />
            </Button>
          </DialogPrimitive.Trigger>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-slate-900/40 transition-opacity data-[state=closed]:opacity-0 starting:opacity-0" />
            <DialogPrimitive.Content className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-white shadow-xl transition-transform duration-200 focus:outline-none starting:-translate-x-full">
              <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
              <DialogPrimitive.Description className="sr-only">Main navigation and account</DialogPrimitive.Description>
              <SidebarContent onNavigate={() => setDrawerOpen(false)} />
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
        <span className="truncate text-sm font-semibold">{current?.label ?? 'Joineazy'}</span>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <Outlet />
      </main>
    </div>
  )
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
  )
}
