import { ArrowRight, BarChart3, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { EmptyState, Mono, Panel, Skeleton } from '@/components/ui/misc'
import { AssignmentFormDialog } from '@/features/professor/AssignmentFormDialog'
import { CompletionByAssignmentChart, StatusBreakdownBar } from '@/features/professor/charts'
import { useAdminOverview } from '@/features/professor/queries'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { Attention, Deadlines, RecentConfirmations } from '@/features/professor/Insights'
import type { AdminOverview } from '@/lib/types'

export function ProfessorOverviewPage() {
  const { data, isPending, isError, refetch } = useAdminOverview()
  const [creating, setCreating] = useState(false)

  return (
    <>
      <PageHeader
        title="Class overview"
        description={data && `${data.kpis.assignments} assignments · ${data.kpis.groups} groups · ${data.kpis.students} students`}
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
  return (
    <div className="space-y-5">
      <Panel className="grid gap-6 p-5 sm:p-6 xl:grid-cols-[32%_1fr] xl:items-center">
        <div>
          <h2 className="eyebrow">Overall completion</h2>
          <p className="mt-2 text-5xl font-bold tracking-[-0.05em]">{kpis.completionRate}%</p>
          <p className="mt-2 text-muted"><Mono>{kpis.submittedPairs}/{kpis.targetedPairs}</Mono> group submissions confirmed</p>
        </div>
        <div className="min-w-0 xl:border-l xl:border-line xl:pl-8">
          <h2 className="mb-3 font-semibold">Submitted vs pending</h2>
          <StatusBreakdownBar breakdown={statusBreakdown} />
        </div>
      </Panel>
      <div className="grid items-start gap-5 xl:grid-cols-[1.15fr_1fr]">
        <div className="contents xl:block xl:min-w-0 xl:space-y-5">
          <Panel className="order-2 p-5">
            <h2 className="section-heading mb-3"><BarChart3 />Completion by assignment</h2>
            <CompletionByAssignmentChart rows={completionByAssignment} compact={compact} />
            <Link to="/professor/tracking" className="mt-3 inline-flex items-center gap-2 font-medium text-indigo-700 hover:underline">
              Open tracking <ArrowRight size={15} />
            </Link>
          </Panel>
          <div className="order-3"><Deadlines overview={overview} /></div>
        </div>
        <div className="contents xl:block xl:min-w-0 xl:space-y-5">
          <Attention overview={overview} />
          <div className="order-4"><RecentConfirmations overview={overview} /></div>
        </div>
      </div>
    </div>
  )
}
