import { CalendarDays, ChevronRight, ListChecks, UsersRound } from 'lucide-react'
import { Link } from 'react-router'
import { Activity, DateTile, type ActivityEntry } from '@/components/Activity'
import { StatusBadge } from '@/components/status'
import { Mono, Panel } from '@/components/ui/misc'
import { useNow } from '@/hooks/useNow'
import { formatRelative } from '@/lib/format'
import type { CourseOverview } from '@/lib/types'

const titlesById = (overview: CourseOverview) => new Map(overview.assignments.map((a) => [a.id, a]))

export function Attention({ overview }: { overview: CourseOverview }) {
  const ungrouped = overview.studentMatrix.filter((s) => !s.group)
  const byId = titlesById(overview)
  const issues = overview.submissions
    .filter((row) => row.status === 'OVERDUE' || row.status === 'ACKNOWLEDGED')
    .map((row) => ({ row, assignment: byId.get(row.assignmentId)! }))
    .sort((a, b) => Number(b.row.status === 'OVERDUE') - Number(a.row.status === 'OVERDUE') ||
      Date.parse(a.assignment.dueDate) - Date.parse(b.assignment.dueDate))

  return (
    <Panel className="p-5">
      <h2 className="section-heading"><ListChecks />Needs attention</h2>
      <div className="mt-2 max-h-96 divide-y divide-line overflow-y-auto">
        {issues.map(({ row, assignment }) => (
          <Link aria-label={`Review ${row.ownerName} submission`} key={row.ownerId + assignment.id} to={`/professor/assignments/${assignment.id}`}
            className="flex flex-wrap items-center justify-between gap-2 py-3 hover:text-indigo-700 focus-visible:-outline-offset-2">
            <div>
              <p className="font-semibold">{row.ownerName}</p>
              <p className="mt-0.5 text-xs text-muted">{assignment.title} · Due {formatRelative(assignment.dueDate)}</p>
            </div>
            <StatusBadge status={row.status} />
          </Link>
        ))}
        {!issues.length && !ungrouped.length && <p className="pt-3 text-muted">Everyone has a group. No overdue work or unfinished confirmations.</p>}
      </div>
      {ungrouped.length > 0 && (
        <Link to="?tab=tracking&view=ungrouped" className="flex items-center justify-between gap-3 border-t border-line pt-3 hover:text-indigo-700 focus-visible:-outline-offset-2">
          <div>
            <p className="flex items-center gap-2 font-semibold"><UsersRound size={16} />Without a group ({ungrouped.length})</p>
            <p className="mt-1 text-xs text-muted">{ungrouped.slice(0, 3).map((s) => s.fullName).join(', ')}{ungrouped.length > 3 && '…'}</p>
          </div>
          <ChevronRight size={16} />
        </Link>
      )}
    </Panel>
  )
}

export function RecentConfirmations({ overview }: { overview: CourseOverview }) {
  const byId = titlesById(overview)
  const entries: ActivityEntry[] = overview.submissions.flatMap((row) =>
    row.confirmedAt && row.confirmedBy
      ? [{
          id: row.ownerId + row.assignmentId,
          assignment: byId.get(row.assignmentId)!.title,
          group: row.ownerType === 'GROUP' ? row.ownerName : undefined,
          person: row.confirmedBy.fullName,
          time: row.confirmedAt,
        }]
      : [],
  )
  return <Activity entries={entries} title="Recent submissions" />
}

export function Deadlines({ overview }: { overview: CourseOverview }) {
  const now = useNow()
  const upcoming = overview.assignments.filter((a) => Date.parse(a.dueDate) >= now.getTime())
    .sort((a, b) => Date.parse(a.dueDate) - Date.parse(b.dueDate)).slice(0, 5)
  return (
    <Panel className="p-5">
      <h2 className="section-heading"><CalendarDays />Upcoming deadlines</h2>
      <div className="mt-2 divide-y divide-line">
        {upcoming.map((a) => (
          <Link key={a.id} to={`/professor/assignments/${a.id}`} className="flex items-center gap-3 py-3 last:pb-0 hover:text-indigo-700">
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
