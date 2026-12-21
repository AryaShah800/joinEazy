import { Table2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/AppShell'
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
  PENDING: 'text-amber-600',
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
      <span className="text-slate-300" title={`${title}: not assigned`}>
        <span aria-hidden>—</span>
        <span className="sr-only">Not assigned</span>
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
        <Mono className={cn('text-[0.6875rem]', cell.isLate ? 'text-rose-600' : 'text-muted')} aria-hidden>
          {formatShortDate(cell.confirmedAt)}
          {cell.isLate && ' late'}
        </Mono>
      ) : (
        <span className="text-[0.6875rem] text-muted" aria-hidden>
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
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr className="text-xs text-muted">
            <th scope="col" className="sticky left-0 z-10 min-w-44 border-b border-line bg-white px-4 py-3 text-left font-medium">
              {firstHeader}
            </th>
            {assignments.map((a) => (
              <th key={a.id} scope="col" className="min-w-28 border-b border-line px-3 py-3 text-center align-bottom font-medium">
                <Link to={`/professor/assignments/${a.id}`} className="line-clamp-2 text-slate-700 hover:text-indigo-600">
                  {a.title}
                </Link>
                <Mono className="mt-0.5 block text-[0.6875rem] font-normal">due {formatShortDate(a.dueDate)}</Mono>
              </th>
            ))}
            <th scope="col" className="border-b border-line px-4 py-3 text-right font-medium">
              Done
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="group">
              <th scope="row" className="sticky left-0 z-10 border-b border-line bg-white px-4 py-3 text-left font-normal group-hover:bg-slate-50">
                {row.head}
              </th>
              {row.cells.map((cell, i) => (
                <td key={cell.assignmentId} className="border-b border-line px-3 py-3 text-center group-hover:bg-slate-50">
                  <StatusCell cell={cell} title={assignments[i]?.title ?? ''} />
                </td>
              ))}
              <td className="border-b border-line px-4 py-3 text-right group-hover:bg-slate-50">
                <Mono className="text-ink">{row.ratio}</Mono>
              </td>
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
  const { data, isPending, isError, refetch } = useAdminOverview()

  return (
    <>
      <PageHeader title="Submission tracking" description="Who has confirmed what, by group and by student." />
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
        <Tabs defaultValue="groups">
          <TabsList className="mb-4">
            <TabsTrigger value="groups">By group ({data.groupMatrix.length})</TabsTrigger>
            <TabsTrigger value="students">By student ({data.studentMatrix.length})</TabsTrigger>
          </TabsList>
          <Panel>
            <Legend />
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
                    rows={data.groupMatrix.map((g) => ({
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
                  rows={data.studentMatrix.map((s) => ({
                    key: s.userId,
                    ratio: `${s.submitted}/${s.targeted}`,
                    cells: s.statuses,
                    head: (
                      <>
                        <span className="block font-medium text-ink">{s.fullName}</span>
                        <span className="flex gap-2 text-xs text-muted">
                          <Mono>{s.studentCode}</Mono>
                          <span className={s.group ? undefined : 'text-amber-700'}>{s.group?.name ?? 'No group'}</span>
                        </span>
                      </>
                    ),
                  }))}
                />
              </TabsContent>
            </div>
          </Panel>
        </Tabs>
      )}
    </>
  )
}
