import { ArrowRight, CalendarDays, ClipboardList, PartyPopper, UsersRound } from 'lucide-react'
import { Link } from 'react-router'
import { useCurrentUser } from '@/auth/context'
import { PageHeader } from '@/components/layout/AppShell'
import { DateTile } from '@/components/Activity'
import { GroupActivity, GroupProgress } from '@/features/student/GroupProgress'
import { StatusBadge } from '@/components/status'
import { Button } from '@/components/ui/button'
import { EmptyState, Mono, Panel, Skeleton } from '@/components/ui/misc'
import { DueDate } from '@/features/student/DueDate'
import { useStudentProgress } from '@/features/student/queries'
import { formatRelative, initials } from '@/lib/format'
import type { StudentProgress } from '@/lib/types'

export function StudentDashboardPage() {
  const user = useCurrentUser()
  const { data, isPending, isError, refetch } = useStudentProgress()
  const firstName = user.fullName.split(' ')[0]

  return (
    <>
      <PageHeader title={`Hi, ${firstName}`} description={data?.group ? `${data.group.name} · Group overview` : undefined} />
      {isPending ? (
        <div className="space-y-4">
          <Skeleton className="h-44 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
        </div>
      ) : isError ? (
        <Panel>
          <EmptyState icon={<ClipboardList />} title="Progress didn’t load" action={<Button onClick={() => refetch()}>Try again</Button>} />
        </Panel>
      ) : data.group ? (
        <GroupedDashboard progress={data} />
      ) : (
        <NoGroupDashboard assignments={data.assignments} />
      )}
    </>
  )
}

function GroupedDashboard({ progress }: { progress: StudentProgress }) {
  const { group, assignments } = progress
  const timeline = [...assignments].sort((a, b) => Date.parse(a.dueDate) - Date.parse(b.dueDate))
  const next = timeline.find((a) => a.status !== 'SUBMITTED')

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
      {next ? (
        <Panel className="relative isolate overflow-hidden p-5 sm:p-6">
          <div aria-hidden className="grid-paper absolute inset-y-0 right-0 -z-10 hidden w-2/5 bg-indigo-50/50 [mask-image:linear-gradient(to_right,transparent,black)] sm:block" />
          <img alt="" src="/campus.svg" className="absolute right-3 bottom-5 -z-10 hidden w-2/5 sm:block" />
          <div className="sm:max-w-[60%]">
            <p className="eyebrow text-indigo-700"><CalendarDays size={16} />{next.status === 'OVERDUE' ? 'Past deadline' : 'Next deadline'}</p>
            <h2 className="mt-4 text-2xl leading-tight font-semibold tracking-tight">{next.title}</h2>
            <div className="mt-2"><DueDate iso={next.dueDate} status={next.status} /></div>
            <Button className="mt-5" asChild>
              <Link to="/student/assignments">{next.status === 'ACKNOWLEDGED' ? 'Review confirmation' : 'View assignments'}<ArrowRight /></Link>
            </Button>
          </div>
        </Panel>
      ) : (
        <Panel><EmptyState icon={<PartyPopper />} title="Your group is all caught up">
          New assignments will appear here when your professor posts them.
        </EmptyState></Panel>
      )}
      <GroupProgress segments={timeline.map((a) => ({ key: a.id, status: a.status, label: a.title }))} />
      <div className="space-y-5">
        <DeadlineTimeline assignments={timeline} />
        <Panel>
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="section-heading"><UsersRound />Group members</h2>
            <Button variant="link" size="sm" asChild>
              <Link to="/student/group">Manage</Link>
            </Button>
          </div>
          <ul className="space-y-3 px-5 py-4">
            {group!.members.map((m) => (
              <li key={m.userId} className="flex items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
                  {initials(m.fullName)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{m.fullName}</p>
                  <Mono className="text-xs text-muted">{m.studentCode}</Mono>
                </div>
                {m.memberRole === 'LEADER' && <span className="text-xs text-muted">Leader</span>}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <aside><GroupActivity /></aside>
    </div>
  )
}

function DeadlineTimeline({ assignments, showStatus = true }: { assignments: StudentProgress['assignments']; showStatus?: boolean }) {
  if (assignments.length === 0) return null
  return (
    <Panel className="px-5">
      <h2 className="section-heading pt-5"><CalendarDays />Deadline timeline</h2>
      <ul className="divide-y divide-line">
        {assignments.map((a) => (
          <li key={a.id} className="flex items-center gap-4 py-4">
            <DateTile iso={a.dueDate} />
            <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold">{a.title}</p>
                <p className="mt-1 text-xs text-muted">{a.confirmedBy ? 'Confirmed by ' + a.confirmedBy.fullName : 'Due ' + formatRelative(a.dueDate)}</p>
              </div>
              {showStatus && <StatusBadge status={a.status} isLate={a.isLate} />}
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function NoGroupDashboard({ assignments }: { assignments: StudentProgress['assignments'] }) {
  const timeline = [...assignments].sort((a, b) => Date.parse(a.dueDate) - Date.parse(b.dueDate))
  const count = assignments.length
  return (
    <div className="space-y-5">
      <Panel>
        <EmptyState
          icon={<UsersRound />}
          title="You’re not in a group yet"
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link to="/student/group">Create a group</Link>
              </Button>
              <Button variant="secondary" asChild>
                <Link to="/student/assignments">View assignments</Link>
              </Button>
            </div>
          }
        >
          {count > 0
            ? `${count} ${count === 1 ? 'assignment is' : 'assignments are'} waiting. Create a group, or ask a classmate to add you with your student ID, so you can confirm submissions.`
            : 'Create a group, or ask a classmate to add you with your student ID.'}
        </EmptyState>
      </Panel>
      {/* Every row would read "No group", so the badge adds nothing here. */}
      <DeadlineTimeline assignments={timeline} showStatus={false} />
    </div>
  )
}
