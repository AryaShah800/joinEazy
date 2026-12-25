import { ChartNoAxesColumn, ChevronRight, ClipboardList, UsersRound } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router'
import { Activity, DateTile, type ActivityEntry } from '@/components/Activity'
import { PageHeader } from '@/components/layout/AppShell'
import { BackLink, LoadError } from '@/components/PageState'
import { SegmentedProgress, StatusBadge, StatusLegend, TypeBadge } from '@/components/status'
import { Button } from '@/components/ui/button'
import { EmptyState, Mono, Panel, Skeleton, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/misc'
import { DueDate } from '@/features/student/DueDate'
import { GroupPanel } from '@/features/student/GroupPanel'
import { useStudentCourse } from '@/features/student/queries'
import type { StudentAssignment, StudentCourse } from '@/lib/types'

export function StudentCoursePage() {
  const { courseId = '' } = useParams()
  const { data, isPending, isError, error, refetch } = useStudentCourse(courseId)
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'group' ? 'group' : 'assignments'
  const back = <BackLink to="/student">My courses</BackLink>

  if (isPending) {
    return (
      <>
        {back}
        <Skeleton className="mb-6 h-14 w-2/3" />
        <Skeleton className="h-80 rounded-2xl" />
      </>
    )
  }
  if (isError) return <>{back}<LoadError error={error} what="course" home="/student" onRetry={refetch} /></>

  const { course, group } = data
  return (
    <>
      {back}
      <PageHeader title={course.title} description={`${course.code} · ${course.professor.fullName} · ${course.studentCount} ${course.studentCount === 1 ? 'student' : 'students'}`} />
      <Tabs value={tab} onValueChange={(value) => setParams(value === 'group' ? { tab: 'group' } : {}, { replace: true })}>
        <TabsList className="mb-5 flex">
          <TabsTrigger value="assignments">Assignments ({data.assignments.length})</TabsTrigger>
          <TabsTrigger value="group">{group ? 'My group' : 'Set up a group'}</TabsTrigger>
        </TabsList>
        <TabsContent value="assignments"><Assignments data={data} /></TabsContent>
        <TabsContent value="group"><GroupPanel courseId={course.id} group={group} /></TabsContent>
      </Tabs>
    </>
  )
}

function Assignments({ data: { course, group, totals, assignments } }: { data: StudentCourse }) {
  if (!assignments.length) {
    return (
      <Panel>
        <EmptyState icon={<ClipboardList />} title="No assignments yet">
          When {course.professor.fullName} posts work for this course, it shows up here.
        </EmptyState>
      </Panel>
    )
  }
  const open = assignments.filter((a) => a.submission.status !== 'SUBMITTED')
  const done = assignments.filter((a) => a.submission.status === 'SUBMITTED')
  const needsGroup = assignments.some((a) => a.submission.status === 'NO_GROUP')

  const activity: ActivityEntry[] = assignments.flatMap(({ id, title, submission: s }) => [
    ...(s.acknowledgedAt && s.acknowledgedBy
      ? [{ id: `${id}-upload`, time: s.acknowledgedAt, person: s.acknowledgedBy.fullName, assignment: title, upload: true }]
      : []),
    ...(s.confirmedAt && s.confirmedBy ? [{ id, time: s.confirmedAt, person: s.confirmedBy.fullName, assignment: title }] : []),
  ])

  return (
    <div className="workspace-grid">
      <div className="space-y-6">
        {needsGroup && (
          <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-amber-900">Group assignments need a group. Create one, or ask a classmate to add you.</p>
            <Button size="sm" asChild>
              <Link to="?tab=group"><UsersRound />Set up your group</Link>
            </Button>
          </div>
        )}
        <AssignmentList title="To do" items={open} empty="Everything in this course is submitted." />
        {done.length > 0 && <AssignmentList title="Submitted" items={done} />}
      </div>
      <aside className="space-y-5">
        <Panel className="p-5">
          <h2 className="section-heading"><ChartNoAxesColumn />Course progress</h2>
          <div className="mt-4 flex items-baseline gap-2">
            <Mono className="text-4xl font-semibold tracking-tight">{totals.submitted}/{totals.assigned}</Mono>
            <span className="text-muted">submitted</span>
            <Mono className="ml-auto">{totals.percent}%</Mono>
          </div>
          <SegmentedProgress className="my-4 h-3.5" segments={assignments.map((a) => ({ key: a.id, label: a.title, status: a.submission.status }))} />
          <StatusLegend statuses={[...new Set(assignments.map((a) => a.submission.status))]} />
        </Panel>
        <Activity title={group ? 'You and your group' : 'Your activity'} entries={activity} />
      </aside>
    </div>
  )
}

function AssignmentList({ title, items, empty }: { title: string; items: StudentAssignment[]; empty?: string }) {
  return (
    <section>
      <h2 className="mb-3 text-base font-semibold tracking-tight">{title} <span className="font-normal text-muted">({items.length})</span></h2>
      {items.length ? (
        <ul className="space-y-3">
          {items.map((a) => (
            <li key={a.id}>
              <Link
                to={`/student/assignments/${a.id}`}
                className="group flex items-center gap-4 rounded-2xl border border-line bg-white p-4 shadow-xs transition-colors hover:border-indigo-300 sm:p-5"
              >
                <DateTile iso={a.dueDate} />
                <span className="flex min-w-0 flex-1 flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <span className="min-w-0">
                    <span className="block text-base font-semibold tracking-tight">{a.title}</span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
                      <TypeBadge type={a.submissionType} />
                      <DueDate iso={a.dueDate} status={a.submission.status} />
                    </span>
                  </span>
                  <StatusBadge status={a.submission.status} isLate={a.submission.isLate} className="shrink-0" />
                </span>
                <ChevronRight className="size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 max-sm:hidden" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Panel className="flex items-center gap-3 p-5 text-muted">{empty}</Panel>
      )}
    </section>
  )
}
