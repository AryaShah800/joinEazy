import { Table2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/layout/AppShell'
import { Input } from '@/components/ui/field'
import { SegmentedProgress } from '@/components/status'
import { Button } from '@/components/ui/button'
import { EmptyState, Mono, Panel, Skeleton, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/misc'
import { useAdminOverview } from '@/features/professor/queries'
import { formatDateTime, formatShortDate } from '@/lib/format'
import { STATUS_META } from '@/lib/status'
import type { AdminOverview, MatrixCell, SubmissionStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

const ICON_TONE: Record<SubmissionStatus, string> = {
  SUBMITTED: 'text-emerald-600',
  ACKNOWLEDGED: 'text-indigo-500',
  PENDING: 'text-amber-500',
  OVERDUE: 'text-rose-600',
  NO_GROUP: 'text-slate-400',
  NOT_ASSIGNED: 'text-slate-300',
}

function describe(cell: MatrixCell, title: string) {
  const parts = [`${title}: ${STATUS_META[cell.status].label}`]
  if (cell.isLate) parts.push('late')
  if (cell.confirmedBy && cell.confirmedAt) parts.push(`by ${cell.confirmedBy.fullName}, ${formatDateTime(cell.confirmedAt)}`)
  return parts.join(', ')
}

function StatusCell({ cell, title }: { cell: MatrixCell; title: string }) {
  if (cell.status === 'NOT_ASSIGNED') {
    return (
      <span className="text-muted" title={`${title}: not assigned`}>
        <span className="text-xs">Not assigned</span>
      </span>
    )
  }
  const { icon: Icon, label } = STATUS_META[cell.status]
  const description = describe(cell, title)
  return (
    <span className="inline-flex flex-col items-center gap-0.5" title={description}>
      <Icon className={cn('size-4', ICON_TONE[cell.status])} aria-hidden />
      <span className="sr-only">{description}</span>
      {cell.status === 'SUBMITTED' && cell.confirmedAt ? (
        <Mono className="text-[0.6875rem] text-muted" aria-hidden>
          <span className="block font-sans text-xs">Submitted</span>
          {formatShortDate(cell.confirmedAt)}
          {cell.isLate && <span className="text-rose-600"> late</span>}
        </Mono>
      ) : (
        <span className="text-xs text-muted" aria-hidden>
          {cell.status === 'ACKNOWLEDGED' ? 'Awaiting' : label}
        </span>
      )}
    </span>
  )
}

function Matrix({
  assignments,
  firstHeader,
  rows,
}: {
  assignments: AdminOverview['assignments']
  firstHeader: string
  rows: { key: string; head: ReactNode; ratio: string; cells: MatrixCell[] }[]
}) {
  return (
    // `relative` makes this the containing block for the cells' absolute sr-only labels, which otherwise widen the page.
    <div className="relative overflow-x-auto rounded-b-2xl" role="region" aria-label="Submission matrix" tabIndex={0}>
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr className="text-xs text-muted">
            <th scope="col" className="sticky left-0 z-10 w-40 min-w-40 border-r border-b border-line bg-page px-3 sm:w-52 sm:min-w-52 py-3 text-left font-medium">
              {firstHeader}
            </th>
            {assignments.map((a) => (
              <th key={a.id} scope="col" className="min-w-32 border-b border-line bg-page px-3 py-3 text-center align-bottom font-medium">
                <Link to={`/professor/assignments/${a.id}`} className="line-clamp-2 text-slate-700 hover:text-indigo-600">
                  {a.title}
                </Link>
                <Mono className="mt-0.5 block text-[0.6875rem] font-normal">due {formatShortDate(a.dueDate)}</Mono>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="group">
              <th scope="row" className="sticky left-0 z-10 border-r border-b border-line bg-white px-3 py-4 text-left font-normal group-hover:bg-slate-50">
                {row.head}
                <div className="mt-1 flex items-center gap-2">
                  <Mono className="text-xs">{row.ratio}</Mono>
                  <SegmentedProgress className="h-1.5 flex-1" segments={row.cells.flatMap((c, i) =>
                    c.status === 'NOT_ASSIGNED' ? [] : [{ key: c.assignmentId, label: assignments[i]!.title, status: c.status }],
                  )} />
                </div>
              </th>
              {row.cells.map((cell, i) => (
                <td key={cell.assignmentId} className="border-b border-line px-3 py-3 text-center group-hover:bg-slate-50">
                  <StatusCell cell={cell} title={assignments[i]?.title ?? ''} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Legend() {
  const shown: SubmissionStatus[] = ['SUBMITTED', 'ACKNOWLEDGED', 'PENDING', 'OVERDUE', 'NO_GROUP']
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 px-4 py-3 text-xs text-muted">
      {shown.map((s) => {
        const Icon = STATUS_META[s].icon
        return (
          <li key={s} className="inline-flex items-center gap-1.5">
            <Icon className={cn('size-3.5', ICON_TONE[s])} aria-hidden />
            {STATUS_META[s].label}
          </li>
        )
      })}
      <li className="inline-flex items-center gap-1.5">
        <span className="text-slate-300">—</span>
        Not assigned
      </li>
    </ul>
  )
}

export function TrackingPage() {
  const location = useLocation()
  return <TrackingWorkspace key={location.key} />
}

function TrackingWorkspace() {
  const { data, isPending, isError, refetch } = useAdminOverview()
  const [params] = useSearchParams()
  const [view, setView] = useState(params.get('view') === 'ungrouped' ? 'students' : 'groups')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState(params.get('view') === 'ungrouped' ? 'NO_GROUP' : '')
  const matches = (text: string, cells: MatrixCell[]) =>
    text.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!filter || filter === 'NO_GROUP' || cells.some((c) => c.status === filter))
  const groups = data?.groupMatrix.filter((g) =>
    matches([g.name, ...g.members.flatMap((m) => [m.fullName, m.studentCode])].join(' '), g.statuses),
  ) ?? []
  const students = data?.studentMatrix.filter((s) =>
    (filter !== 'NO_GROUP' || !s.group) && matches([s.fullName, s.studentCode, s.group?.name].join(' '), s.statuses),
  ) ?? []

  return (
    <>
      <PageHeader title="Submission tracking" description="Select an assignment title to see who confirmed each step." />
      {isPending ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : isError ? (
        <Panel>
          <EmptyState icon={<Table2 />} title="Tracking didn’t load" action={<Button onClick={() => refetch()}>Try again</Button>} />
        </Panel>
      ) : data.assignments.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<Table2 />}
            title="Nothing to track yet"
            action={
              <Button asChild>
                <Link to="/professor/assignments">Create an assignment</Link>
              </Button>
            }
          >
            Once you publish an assignment, every group’s progress shows up here.
          </EmptyState>
        </Panel>
      ) : (
        <Tabs value={view} onValueChange={(value) => { setView(value); setFilter(''); setQuery('') }}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <TabsList>
              <TabsTrigger value="groups">By group ({data.groupMatrix.length})</TabsTrigger>
              <TabsTrigger value="students">By student ({data.studentMatrix.length})</TabsTrigger>
            </TabsList>
            <div className="flex w-full gap-2 sm:w-auto">
              <Input type="search" className="min-w-0 sm:w-60" aria-label="Search by name or ID" placeholder="Search name or ID" value={query} onChange={(e) => setQuery(e.target.value)} />
              <select className="max-w-[48%] rounded-lg border border-slate-300 bg-white px-2 text-sm" aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="">All statuses</option>
                <option value="OVERDUE">Overdue</option>
                <option value="ACKNOWLEDGED">Awaiting confirmation</option>
                <option value="PENDING">Pending</option>
                <option value="SUBMITTED">Submitted</option>
                {view === 'students' && <option value="NO_GROUP">No group</option>}
              </select>
            </div>
          </div>
          <Panel>
            <Legend />
            <p className="px-4 pb-3 text-xs text-muted sm:hidden">Scroll sideways to see more assignments.</p>
            <div className="border-t border-line">
              <TabsContent value="groups">
                {data.groupMatrix.length === 0 ? (
                  <EmptyState icon={<Table2 />} title="No groups yet">
                    Students form groups from their own workspace.
                  </EmptyState>
                ) : (
                  <Matrix
                    assignments={data.assignments}
                    firstHeader="Group"
                    rows={groups.map((g) => ({
                      key: g.groupId,
                      ratio: `${g.submitted}/${g.targeted}`,
                      cells: g.statuses,
                      head: (
                        <>
                          <span className="block font-medium text-ink">{g.name}</span>
                          <span className="block truncate text-xs text-muted">{g.members.map((m) => m.fullName.split(' ')[0]).join(', ')}</span>
                        </>
                      ),
                    }))}
                  />
                )}
              </TabsContent>
              <TabsContent value="students">
                <Matrix
                  assignments={data.assignments}
                  firstHeader="Student"
                  rows={students.map((s) => ({
                    key: s.userId,
                    ratio: `${s.submitted}/${s.targeted}`,
                    cells: s.statuses,
                    head: (
                      <>
                        <span className="block font-medium text-ink">{s.fullName}</span>
                        <span className="flex flex-wrap gap-x-2 text-xs text-muted">
                          <Mono>{s.studentCode}</Mono>
                          <span className={s.group ? undefined : 'text-amber-700'}>{s.group?.name ?? 'No group'}</span>
                        </span>
                      </>
                    ),
                  }))}
                />
              </TabsContent>
            </div>
            {(view === 'groups' ? !groups.length && data.groupMatrix.length > 0 : !students.length) && (
              <EmptyState icon={<Table2 />} title="No matching rows" action={
                <Button variant="secondary" onClick={() => { setQuery(''); setFilter('') }}>Clear filters</Button>
              } />
            )}
          </Panel>
        </Tabs>
      )}
    </>
  )
}
