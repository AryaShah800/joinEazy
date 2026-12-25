import { CalendarDays, LayoutDashboard, LogOut, Menu, X } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { useState, type ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useCurrentUser, useAuth } from '@/auth/context'
import { CourseCode } from '@/components/CourseIdentity'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { Mono } from '@/components/ui/misc'
import { useTaughtCourses } from '@/features/professor/queries'
import { useStudentCourses } from '@/features/student/queries'
import { useNow } from '@/hooks/useNow'
import { usePageTitle } from '@/hooks/usePageTitle'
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
    'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
    isActive ? 'bg-[#344361] font-semibold text-white' : 'text-slate-200 hover:bg-[#263657] hover:text-white',
  )

function RoleLabel({ role }: { role: User['role'] }) {
  return <span className="text-[13px] font-medium">{role === 'ADMIN' ? 'Professor' : 'Student'}</span>
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const user = useCurrentUser()
  const { logout } = useAuth()
  const home = HOME[user.role]
  const courses = useSidebarCourses(user.role)
  return (
    <div className="on-dark flex h-full flex-col bg-navy text-white">
      <div className="flex min-h-20 items-center justify-between px-6">
        <Logo inverse />
        {onNavigate && <Button size="icon" variant="ghost" className="text-white" aria-label="Close navigation" onClick={onNavigate}><X /></Button>}
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pt-2" aria-label="Main">
        <NavLink to={home.to} end onClick={onNavigate} className={navLinkClass}>
          <LayoutDashboard className="size-[18px]" aria-hidden />
          {home.label}
        </NavLink>
        {courses.length > 0 && (
          <ul className="mt-5 space-y-1 border-t border-white/15 pt-3">
            {courses.map((course) => (
              <li key={course.id}>
                <NavLink to={`${home.to}/courses/${course.id}`} onClick={onNavigate} className={navLinkClass}>
                  <span className="min-w-0">
                    <CourseCode code={course.code} />
                    <span className="mt-0.5 block text-[13px] leading-snug">{course.title}</span>
                  </span>
                </NavLink>
              </li>
            ))}
          </ul>
        )}
      </nav>
      <div className="border-t border-white/15 p-3">
        <div className="flex items-center gap-2.5 px-1.5 py-1">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-200 text-xs font-semibold text-navy">
            {initials(user.fullName)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user.fullName}</p>
            <div className="mb-0.5 text-slate-300"><RoleLabel role={user.role} /></div>
            {user.studentCode ? (
              <Mono className="text-xs text-slate-300">{user.studentCode}</Mono>
            ) : (
              <p className="truncate text-xs text-slate-300">{user.email}</p>
            )}
          </div>
          <Button variant="ghost" size="icon" className="text-slate-200" onClick={logout} aria-label="Sign out" title="Sign out">
            <LogOut />
          </Button>
        </div>
      </div>
    </div>
  )
}

export function AppShell() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const user = useCurrentUser()

  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block">
        <SidebarContent />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white px-4 lg:hidden">
        <DialogPrimitive.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
          <DialogPrimitive.Trigger asChild>
            <Button className="lg:hidden" variant="ghost" size="icon" aria-label="Open navigation">
              <Menu />
            </Button>
          </DialogPrimitive.Trigger>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-slate-900/40 transition-opacity data-[state=closed]:opacity-0 starting:opacity-0" />
            <DialogPrimitive.Content className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-navy transition-transform duration-200 focus:outline-none starting:-translate-x-full">
              <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
              <DialogPrimitive.Description className="sr-only">Main navigation and account</DialogPrimitive.Description>
              <SidebarContent onNavigate={() => setDrawerOpen(false)} />
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
        <Logo />
        <div className="ml-auto"><RoleLabel role={user.role} /></div>
      </header>

      <main tabIndex={-1} className="mx-auto focus:outline-none w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
        <Outlet />
      </main>
    </div>
  )
}

export function Today() {
  const now = useNow()
  return (
    <span className="hidden items-center gap-2 text-[13px] font-medium text-muted sm:inline-flex">
      <CalendarDays size={16} aria-hidden />
      {now.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
    </span>
  )
}

export function PageHeader({
  title,
  description,
  actions,
  showDate,
  tabTitle = title,
}: {
  title: string
  /** Browser tab title, when the heading isn't a good one. */
  tabTitle?: string
  description?: string
  actions?: ReactNode
  showDate?: boolean
}) {
  usePageTitle(tabTitle)
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="page-title">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-3 lg:gap-6">
          {showDate && <Today />}
          {actions}
        </div>
      ) : showDate && <Today />}
    </div>
  )
}
