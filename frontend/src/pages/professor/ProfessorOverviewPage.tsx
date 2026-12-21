import { BarChart3, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { EmptyState, Mono, Panel, Skeleton } from '@/components/ui/misc'
import { AssignmentFormDialog } from '@/features/professor/AssignmentFormDialog'
import { CompletionByAssignmentChart, StatusBreakdownBar } from '@/features/professor/charts'
import { useAdminOverview } from '@/features/professor/queries'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { formatShortDate } from '@/lib/format'
import type { AdminOverview } from '@/lib/types'

export function ProfessorOverviewPage() {
  const { data, isPending, isError, refetch } = useAdminOverview()
  const [creating, setCreating] = useState(false)

  return (
    <>
      <PageHeader
        title="Overview"
        description="How every group is tracking across the term."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus />
            New assignment
          </Button>
        }
      />
      {isPending ? (
        <div className="space-y-4">
          <Skeleton className="h-32 rounded-xl" />
          <div className="grid gap-4 lg:grid-cols-5">
            <Skeleton className="h-64 rounded-xl lg:col-span-3" />
            <Skeleton className="h-64 rounded-xl lg:col-span-2" />
          </div>
        </div>
      ) : isError ? (
        <Panel>
          <EmptyState icon={<BarChart3 />} title="Analytics didn’t load" action={<Button onClick={() => refetch()}>Try again</Button>} />
        </Panel>
      ) : data.kpis.assignments === 0 ? (
        <Panel>
          <EmptyState
            icon={<BarChart3 />}
            title="No assignments yet"
            action={
              <Button onClick={() => setCreating(true)}>
                <Plus />
                Create the first assignment
              </Button>
            }
          >
            Completion charts and tracking appear once groups have work to submit.
          </EmptyState>
        </Panel>
      ) : (
        <Dashboard overview={data} />
      )}
      <AssignmentFormDialog open={creating} onOpenChange={setCreating} />
    </>
  )
}

function Dashboard({ overview }: { overview: AdminOverview }) {
  const { kpis, statusBreakdown, completionByAssignment } = overview
  const compact = useMediaQuery('(max-width: 639px)')
  const stats = [
    { label: 'Assignments', value: kpis.assignments },
    { label: 'Groups', value: kpis.groups },
    { label: 'Students', value: kpis.students },
    { label: 'Students without a group', value: kpis.ungroupedStudents, warn: kpis.ungroupedStudents > 0 },
  ]

  return (
    <div className="space-y-4">
      <Panel className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:items-center">
        <div>
          <p className="text-sm text-muted">Overall completion</p>
          <p className="mt-1 text-5xl font-semibold tracking-tight text-ink">{kpis.completionRate}%</p>
          <p className="mt-2 text-sm text-slate-600">
            <Mono>
              {kpis.submittedPairs}/{kpis.targetedPairs}
            </Mono>{' '}
            group submissions confirmed
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-white p-4">
              <dt className="text-xs text-muted">{s.label}</dt>
              <dd className={s.warn ? 'mt-1 text-2xl font-semibold text-amber-700' : 'mt-1 text-2xl font-semibold text-ink'}>{s.value}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-5">
        <Panel className="p-5 lg:col-span-3">
          <h2 className="text-sm font-semibold">Completion by assignment</h2>
          <p className="mb-4 text-xs text-muted">Share of targeted groups that confirmed a submission.</p>
          <CompletionByAssignmentChart rows={completionByAssignment} compact={compact} />
        </Panel>
        <Panel className="p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold">Submitted vs pending</h2>
          <p className="mb-4 text-xs text-muted">Every group × assignment pair currently targeted.</p>
          <StatusBreakdownBar breakdown={statusBreakdown} />
        </Panel>
      </div>

      <Panel>
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-semibold">Assignments</h2>
          <Button variant="link" size="sm" asChild>
            <Link to="/professor/tracking">Open tracking</Link>
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="px-5 py-2.5 font-medium">Assignment</th>
                <th className="hidden px-5 py-2.5 font-medium sm:table-cell">Due</th>
                <th className="px-5 py-2.5 text-right font-medium">Submitted</th>
                <th className="px-5 py-2.5 text-right font-medium">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {completionByAssignment.map((row) => (
                <tr key={row.assignmentId} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <Link to={`/professor/assignments/${row.assignmentId}`} className="font-medium text-ink hover:text-indigo-600">
                      {row.title}
                    </Link>
                  </td>
                  <td className="hidden px-5 py-3 font-mono text-xs text-slate-600 tabular-nums sm:table-cell">{formatShortDate(row.dueDate)}</td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums">
                    {row.submitted}/{row.targeted}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-slate-600">{row.rate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}
