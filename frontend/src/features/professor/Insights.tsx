import { CalendarDays, ChevronRight, ListChecks, UsersRound } from 'lucide-react'
import { Link } from 'react-router'
import { Activity, DateTile, type ActivityEntry } from '@/components/Activity'
import { StatusBadge } from '@/components/status'
import { Mono, Panel } from '@/components/ui/misc'
import { useNow } from '@/hooks/useNow'
import { formatRelative } from '@/lib/format'
import type { AdminOverview } from '@/lib/types'

export function Attention({ overview }: { overview: AdminOverview }) {
  const ungrouped = overview.studentMatrix.filter((s) => !s.group)
  const issues = overview.groupMatrix.flatMap((group) =>
    group.statuses.flatMap((cell, i) =>
      cell.status === 'OVERDUE' || cell.status === 'ACKNOWLEDGED'
        ? [{ group, cell, assignment: overview.assignments[i]! }]
        : [],
    ),
  ).sort((a, b) => Number(b.cell.status === 'OVERDUE') - Number(a.cell.status === 'OVERDUE') ||
    Date.parse(a.assignment.dueDate) - Date.parse(b.assignment.dueDate))

  return (
    <Panel className="p-5">
      <h2 className="section-heading"><ListChecks />Needs attention</h2>
      <div className="mt-2 max-h-72 divide-y divide-line overflow-y-auto">
        {issues.map(({ group, cell, assignment }) => (
          <Link aria-label={`Review ${group.name} submission`} key={group.groupId + assignment.id} to={`/professor/assignments/${assignment.id}`}
            className="flex flex-wrap items-center justify-between gap-2 py-3 hover:text-indigo-700 focus-visible:-outline-offset-2">
            <div>
              <p className="font-semibold">{group.name}</p>
              <p className="mt-0.5 text-xs text-muted">{assignment.title} · Due {formatRelative(assignment.dueDate)}</p>
            </div>
            <StatusBadge status={cell.status} />
          </Link>
        ))}
        {ungrouped.length > 0 && (
          <Link to="/professor/tracking?view=ungrouped" className="flex items-center justify-between gap-3 py-3 hover:text-indigo-700 focus-visible:-outline-offset-2">
            <div>
              <p className="flex items-center gap-2 font-semibold"><UsersRound size={16} />Without a group ({ungrouped.length})</p>
              <p className="mt-1 text-xs text-muted">{ungrouped.slice(0, 3).map((s) => s.fullName).join(', ')}{ungrouped.length > 3 && '…'}</p>
            </div>
            <ChevronRight size={16} />
          </Link>
        )}
        {!issues.length && !ungrouped.length && <p className="pt-3 text-muted">Everyone has a group. No overdue work or unfinished confirmations.</p>}
      </div>
    </Panel>
  )
}

export function RecentConfirmations({ overview }: { overview: AdminOverview }) {
  const entries: ActivityEntry[] = []
  for (const group of overview.groupMatrix) {
    group.statuses.forEach((cell, i) => {
      if (cell.confirmedAt && cell.confirmedBy) {
        entries.push({
          id: group.groupId + cell.assignmentId,
          assignment: overview.assignments[i]!.title,
          group: group.name,
          person: cell.confirmedBy.fullName,
          time: cell.confirmedAt,
        })
      }
    })
  }
  return <Activity entries={entries} title="Recent confirmations" />
}

export function Deadlines({ overview }: { overview: AdminOverview }) {
  const now = useNow()
  const upcoming = overview.completionByAssignment.filter((a) => Date.parse(a.dueDate) >= now.getTime())
    .sort((a, b) => Date.parse(a.dueDate) - Date.parse(b.dueDate)).slice(0, 5)
  return (
    <Panel className="p-5">
      <h2 className="section-heading"><CalendarDays />Upcoming deadlines</h2>
      <div className="mt-2 divide-y divide-line">
        {upcoming.map((a) => (
          <Link key={a.assignmentId} to={`/professor/assignments/${a.assignmentId}`} className="flex items-center gap-3 py-3 last:pb-0 hover:text-indigo-700">
            <DateTile iso={a.dueDate} />
            <div>
              <p className="font-semibold">{a.title}</p>
              <p className="mt-1 text-xs text-muted"><Mono className="text-xs">{a.submitted}/{a.targeted}</Mono> submitted · Due {formatRelative(a.dueDate)}</p>
            </div>
          </Link>
        ))}
        {!upcoming.length && <p className="pt-3 text-muted">No deadlines ahead.</p>}
      </div>
    </Panel>
  )
}
