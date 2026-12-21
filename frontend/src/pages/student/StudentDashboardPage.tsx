import { ClipboardList, PartyPopper, UsersRound } from 'lucide-react'
import { Link } from 'react-router'
import { useCurrentUser } from '@/auth/context'
import { PageHeader } from '@/components/layout/AppShell'
import { SegmentedProgress, StatusBadge, StatusLegend } from '@/components/status'
import { Button } from '@/components/ui/button'
import { EmptyState, Mono, Panel, Skeleton } from '@/components/ui/misc'
import { DueDate } from '@/features/student/DueDate'
import { useStudentProgress } from '@/features/student/queries'
import { initials } from '@/lib/format'
import type { StudentProgress } from '@/lib/types'

export function StudentDashboardPage() {
  const user = useCurrentUser()
  const { data, isPending, isError, refetch } = useStudentProgress()
  const firstName = user.fullName.split(' ')[0]

  return (
    <>
      <PageHeader title={`Hi, ${firstName}`} description="Here’s where your group stands this term." />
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
        <NoGroupDashboard assigned={data.totals.assigned} />
      )}
    </>
  )
}

function GroupedDashboard({ progress }: { progress: StudentProgress }) {
  const { group, totals, assignments } = progress
  const upcoming = assignments.filter((a) => a.status !== 'SUBMITTED')
  const presentStatuses = (['SUBMITTED', 'ACKNOWLEDGED', 'PENDING', 'OVERDUE'] as const).filter((s) =>
    assignments.some((a) => a.status === s),
  )

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="space-y-4">
        <Panel className="p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-muted">{group!.name}</p>
              <p className="mt-1 flex items-baseline gap-2">
                <Mono className="text-4xl font-semibold tracking-tight text-ink">
                  {totals.submitted}/{totals.assigned}
                </Mono>
                <span className="text-sm text-muted">assignments submitted</span>
              </p>
            </div>
            <Mono className="text-sm text-muted">{totals.percent}%</Mono>
          </div>
          <SegmentedProgress
            className="mt-5 h-3"
            segments={assignments.map((a) => ({ key: a.id, status: a.status, label: a.title }))}
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <StatusLegend statuses={presentStatuses} />
            {totals.overdue > 0 && (
              <span className="text-xs font-medium text-rose-600">
                {totals.overdue} overdue
              </span>
            )}
          </div>
        </Panel>

        <Panel>
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="text-sm font-semibold">Still to submit</h2>
            <Button variant="link" size="sm" asChild>
              <Link to="/student/assignments">All assignments</Link>
            </Button>
          </div>
          {upcoming.length === 0 ? (
            <EmptyState icon={<PartyPopper />} title="Your group is all caught up">
              New assignments will appear here when your professor posts them.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {upcoming.map((a) => (
                <li key={a.id} className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">{a.title}</p>
                    <div className="mt-0.5 text-sm">
                      <DueDate iso={a.dueDate} status={a.status} />
                    </div>
                  </div>
                  <StatusBadge status={a.status} className="shrink-0" />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel className="h-fit">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-semibold">Group members</h2>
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
  )
}

function NoGroupDashboard({ assigned }: { assigned: number }) {
  return (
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
        {assigned > 0
          ? `${assigned} assignments are waiting. Create a group, or ask a classmate to add you with your student ID, so you can confirm submissions.`
          : 'Create a group, or ask a classmate to add you with your student ID.'}
      </EmptyState>
    </Panel>
  )
}
