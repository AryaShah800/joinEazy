import { CalendarDays, LayoutDashboard, LogOut, Menu } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { useState, type ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useCurrentUser, useAuth } from '@/auth/context'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { Mono } from '@/components/ui/misc'
import { useTaughtCourses } from '@/features/professor/queries'
import { useStudentCourses } from '@/features/student/queries'
import { useNow } from '@/hooks/useNow'
import { initials } from '@/lib/format'
import type { User } from '@/lib/types'
import { cn } from '@/lib/utils'

const HOME = {
  STUDENT: { to: '/student', label: 'My courses' },
  ADMIN: { to: '/professor', label: 'Courses you teach' },
} as const

// Reads the same cached list as the dashboards, so the sidebar adds no request of its own there.
function useSidebarCourses(role: User['role']) {
  const student = useStudentCourses(role === 'STUDENT')
  const professor = useTaughtCourses(role === 'ADMIN')
  return (role === 'STUDENT' ? student.data?.courses : professor.data?.courses) ?? []
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
    isActive ? 'bg-indigo-50 font-semibold text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-ink',
  )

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
  const home = HOME[user.role]
  const courses = useSidebarCourses(user.role)
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Logo />
      </div>
      <nav className="flex-1 overflow-y-auto px-3" aria-label="Main">
        <div className="mx-3 mt-7 mb-3 flex items-center justify-between"><p className="eyebrow">Workspace</p><RoleBadge role={user.role} /></div>
        <NavLink to={home.to} end onClick={onNavigate} className={navLinkClass}>
          <LayoutDashboard className="size-[18px]" aria-hidden />
          {home.label}
        </NavLink>
        {courses.length > 0 && (
          <ul className="mt-1 ml-[21px] space-y-0.5 border-l border-line pl-2.5">
            {courses.map((course) => (
              <li key={course.id}>
                <NavLink to={`${home.to}/courses/${course.id}`} onClick={onNavigate} className={navLinkClass}>
                  <span className="min-w-0">
                    <Mono className="block text-[0.6875rem] font-medium opacity-80">{course.code}</Mono>
                    <span className="block truncate text-[13px]">{course.title}</span>
                  </span>
                </NavLink>
              </li>
            ))}
          </ul>
        )}
      </nav>
      <img src="/campus.svg" alt="" className="mb-4 w-full px-3 opacity-70" />
      <div className="border-t border-line p-3">
        <div className="flex items-center gap-2.5 px-1.5 py-1">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-800">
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
  const now = useNow()
  const user = useCurrentUser()

  return (
    <div className="min-h-dvh lg:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-line bg-white lg:block">
        <SidebarContent />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur lg:px-10">
        <DialogPrimitive.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
          <DialogPrimitive.Trigger asChild>
            <Button className="lg:hidden" variant="ghost" size="icon" aria-label="Open navigation">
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
        <div className="lg:hidden"><Logo /></div>
        <div className="hidden items-center gap-3 lg:flex">
          <span className="font-medium">{user.role === 'ADMIN' ? 'Professor workspace' : 'Student workspace'}</span>
        </div>
        <span className="ml-auto hidden items-center gap-2 text-muted sm:flex">
          <CalendarDays size={16} />
          <Mono>{now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</Mono>
        </span>
        <div className="max-sm:ml-auto lg:hidden"><RoleBadge role={user.role} /></div>
      </header>

      <main className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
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
        <h1 className="text-[28px] leading-tight font-bold tracking-[-0.04em] text-ink sm:text-[32px]">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
  )
}
