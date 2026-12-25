import { BarChart3, ClipboardList, Plus } from 'lucide-react'
import { useState } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/layout/AppShell'
import { BackLink, LoadError } from '@/components/PageState'
import { Button } from '@/components/ui/button'
import { EmptyState, Mono, Panel, Skeleton, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/misc'
import { AssignmentFormDialog } from '@/features/professor/AssignmentFormDialog'
import { AssignmentsPanel } from '@/features/professor/AssignmentsPanel'
import { CompletionByAssignmentChart, StatusBreakdownBar } from '@/features/professor/charts'
import { Attention, Deadlines, RecentConfirmations } from '@/features/professor/Insights'
import { useCourseOverview } from '@/features/professor/queries'
import { TrackingPanel } from '@/features/professor/TrackingPanel'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import type { CourseOverview } from '@/lib/types'

const TABS = ['overview', 'assignments', 'tracking'] as const

export function ProfessorCoursePage() {
  const { courseId = '' } = useParams()
  const { data, isPending, isError, error, refetch } = useCourseOverview(courseId)
  const [creating, setCreating] = useState(false)
  const [params, setParams] = useSearchParams()
  const tab = TABS.find((t) => t === params.get('tab')) ?? 'overview'
  const back = <BackLink to="/professor">Courses</BackLink>

  if (isPending) {
    return (
      <>
        {back}
        <Skeleton className="mb-6 h-14 w-2/3" />
        <Skeleton className="mb-5 h-36 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </>
    )
  }
  if (isError) return <>{back}<LoadError error={error} what="course" home="/professor" onRetry={refetch} /></>

  const { course, kpis } = data
  const newAssignment = <Button onClick={() => setCreating(true)}><Plus />New assignment</Button>
  return (
    <>
      {back}
      <PageHeader
        title={course.title}
        description={`${course.code} · ${kpis.students} ${kpis.students === 1 ? 'student' : 'students'} · ${kpis.groups} ${kpis.groups === 1 ? 'group' : 'groups'}`}
        actions={newAssignment}
      />
      {kpis.assignments === 0 ? (
        <Panel>
          <EmptyState icon={<ClipboardList />} title="No assignments yet" action={newAssignment}>
            Set individual work for every student, or group work that each group’s leader signs off.
          </EmptyState>
        </Panel>
      ) : (
        <Tabs value={tab} onValueChange={(value) => setParams(value === 'overview' ? {} : { tab: value }, { replace: true })}>
          <TabsList className="mb-5 flex">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="assignments">Assignments ({kpis.assignments})</TabsTrigger>
            <TabsTrigger value="tracking">Tracking</TabsTrigger>
          </TabsList>
          <TabsContent value="overview"><Overview overview={data} /></TabsContent>
          <TabsContent value="assignments"><AssignmentsPanel overview={data} /></TabsContent>
          {/* Remounts when a link asks for a different view, so its filters start fresh. */}
          <TabsContent value="tracking"><TrackingPanel key={params.get('view')} overview={data} /></TabsContent>
        </Tabs>
      )}
      <AssignmentFormDialog courseId={course.id} open={creating} onOpenChange={setCreating} />
    </>
  )
}

function Overview({ overview }: { overview: CourseOverview }) {
  const { kpis, statusBreakdown, assignments } = overview
  const compact = useMediaQuery('(max-width: 639px)')
  return (
    <div className="space-y-5">
      <Panel className="grid gap-6 p-5 sm:p-6 xl:grid-cols-[32%_1fr] xl:items-center">
        <div>
          <h2 className="text-muted">Overall completion</h2>
          <p className="mt-1 text-5xl font-bold tracking-[-0.05em]">{kpis.completionRate}%</p>
          <p className="mt-2 text-muted"><Mono>{kpis.submitted}/{kpis.expected}</Mono> submissions confirmed</p>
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
            <CompletionByAssignmentChart rows={assignments} compact={compact} />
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
