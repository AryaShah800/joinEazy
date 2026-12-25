import { ChevronRight } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router'
import { Activity, DeadlineDate, type ActivityEntry } from '@/components/Activity'
import { CourseHeader } from '@/components/CourseIdentity'
import { BackLink, LoadError } from '@/components/PageState'
import { SegmentedProgress, StatusBadge, StatusLegend, WorkType } from '@/components/status'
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
        <Skeleton className="mb-5 h-44 sm:h-36" />
        <Skeleton className="h-80" />
      </>
    )
  }
  if (isError) return <>{back}<LoadError error={error} what="course" home="/student" onRetry={refetch} /></>

  const { course, group } = data
  return (
    <>
      {back}
      <CourseHeader course={course} description={`${course.professor.fullName} · ${course.studentCount} ${course.studentCount === 1 ? 'student' : 'students'}`} />
      <Tabs value={tab} onValueChange={(value) => setParams(value === 'group' ? { tab: 'group' } : {}, { replace: true })}>
        <TabsList className="mb-8">
          <TabsTrigger value="assignments">Assignments ({data.assignments.length})</TabsTrigger>
          <TabsTrigger value="group">{group ? 'My group' : 'Set up a group'}</TabsTrigger>
        </TabsList>
        <TabsContent value="assignments"><Assignments data={data} /></TabsContent>
        <TabsContent value="group"><GroupPanel
            courseId={course.id}
            group={group}
            submittedCount={data.assignments.filter((a) => a.submissionType === 'GROUP' && a.submission.status === 'SUBMITTED').length}
          /></TabsContent>
      </Tabs>
    </>
  )
}

function Assignments({ data: { course, group, totals, assignments } }: { data: StudentCourse }) {
  if (!assignments.length) {
    return (
      <Panel>
        <EmptyState title="No assignments yet">
          When {course.professor.fullName} posts work for this course, it shows up here.
        </EmptyState>
      </Panel>
    )
  }
  const open = assignments.filter((a) => !['SUBMITTED', 'NOT_ASSIGNED'].includes(a.submission.status))
  const done = assignments.filter((a) => a.submission.status === 'SUBMITTED')
  const beforeJoining = assignments.filter((a) => a.submission.status === 'NOT_ASSIGNED')
  const needsGroup = assignments.some((a) => a.submission.status === 'NO_GROUP')

  const activity: ActivityEntry[] = assignments.flatMap(({ id, title, submission: s }) => [
    ...(s.acknowledgedAt && s.acknowledgedBy
      ? [{ id: `${id}-upload`, time: s.acknowledgedAt, person: s.acknowledgedBy.fullName, assignment: title, upload: true }]
      : []),
    ...(s.confirmedAt && s.confirmedBy ? [{ id, time: s.confirmedAt, person: s.confirmedBy.fullName, assignment: title }] : []),
  ])

  return (
    <div className="workspace-grid">
      <div className="space-y-9">
        {needsGroup && (
          <div className="flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted">To submit group work, create a group or ask a classmate to add you.</p>
            <Button size="sm" asChild>
              <Link to="?tab=group">Set up your group</Link>
            </Button>
          </div>
        )}
        <AssignmentList title="To do" items={open} empty="Everything in this course is submitted." />
        {done.length > 0 && <AssignmentList title="Submitted" items={done} />}
        {beforeJoining.length > 0 && <AssignmentList title="Submitted before you joined" items={beforeJoining} />}
      </div>
      <aside className="space-y-8">
        <Panel className="p-5">
          <h2 className="section-heading">Course progress</h2>
          <div className="mt-4 flex items-baseline gap-2">
            <Mono className="text-3xl font-bold">{totals.submitted}/{totals.assigned}</Mono>
            <span className="text-muted">submitted</span>
            <span className="ml-auto tabular-nums">{totals.percent}%</span>
          </div>
          <SegmentedProgress className="my-4 h-3.5" segments={[...open, ...done].map((a) => ({ key: a.id, label: a.title, status: a.submission.status }))} />
          <StatusLegend statuses={[...new Set([...open, ...done].map((a) => a.submission.status))]} />
        </Panel>
        <Activity title={group ? 'You and your group' : 'Your activity'} entries={activity} />
      </aside>
    </div>
  )
}

function AssignmentList({ title, items, empty }: { title: string; items: StudentAssignment[]; empty?: string }) {
  return (
    <section>
      <h2 className="section-heading mb-3">{title} <span className="font-normal text-muted">({items.length})</span></h2>
      {items.length ? (
        <ul className="divide-y divide-line border-y border-line">
          {items.map((a) => (
            <li key={a.id}>
              <Link
                to={`/student/assignments/${a.id}`}
                className="row-link sm:py-5"
              >
                <DeadlineDate iso={a.dueDate} />
                <span className="flex min-w-0 flex-1 flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <span className="min-w-0">
                    <span className="block text-base font-semibold">{a.title}</span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-muted">
                      <WorkType type={a.submissionType} />
                      <DueDate iso={a.dueDate} status={a.submission.status} />
                    </span>
                  </span>
                  <StatusBadge status={a.submission.status} isLate={a.submission.isLate} className="shrink-0" />
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted max-sm:hidden" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">{empty}</p>
      )}
    </section>
  )
}
