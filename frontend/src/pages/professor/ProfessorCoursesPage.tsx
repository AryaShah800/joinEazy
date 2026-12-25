import { ArrowRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useCurrentUser } from '@/auth/context'
import { CourseCard, CourseCode } from '@/components/CourseIdentity'
import { CourseProgress } from '@/components/CourseProgress'
import { PageHeader } from '@/components/layout/AppShell'
import { LoadError } from '@/components/PageState'
import { StatusBadge } from '@/components/status'
import { Button } from '@/components/ui/button'
import { EmptyState, Panel, Skeleton } from '@/components/ui/misc'
import { CourseFormDialog } from '@/features/professor/CourseFormDialog'
import { useTaughtCourses } from '@/features/professor/queries'
import { SubmissionSummary } from '@/features/professor/SubmissionSummary'
import { formatRelative, formatShortDate } from '@/lib/format'
import type { StatusBreakdown, TaughtCourse, TaughtCourses } from '@/lib/types'

export function ProfessorCoursesPage() {
  const user = useCurrentUser()
  const { data, isPending, isError, error, refetch } = useTaughtCourses()
  const [creating, setCreating] = useState(false)
  const newCourse = <Button onClick={() => setCreating(true)}><Plus />New course</Button>

  return (
    <>
      <PageHeader title="Courses you teach" description={user.fullName} showDate actions={data?.courses.length ? newCourse : null} />
      {isPending ? (
        <div className="space-y-6" aria-busy="true">
          <Skeleton className="h-44" />
          <Skeleton className="h-80" />
        </div>
      ) : isError ? (
        <LoadError error={error} what="course list" home="/professor" onRetry={refetch} />
      ) : data.courses.length === 0 ? (
        <Panel>
          <EmptyState title="Create your first course" action={newCourse}>
            Once you create a course, students can enrol and you can add assignments.
          </EmptyState>
        </Panel>
      ) : (
        <div className="space-y-9 sm:space-y-10">
          <Summary data={data} />
          <NeedsAttention courses={data.courses} />
          <section>
            <h2 className="section-heading mb-3">Course progress</h2>
            <ul className="grid gap-4 sm:grid-cols-2">
              {data.courses.map((course) => (
                <li key={course.id}><TaughtCourseCard course={course} /></li>
              ))}
            </ul>
          </section>
        </div>
      )}
      <CourseFormDialog open={creating} onOpenChange={setCreating} />
    </>
  )
}

function Summary({ data: { courses, studentCount } }: { data: TaughtCourses }) {
  const breakdown = courses.reduce<StatusBreakdown>(
    (sum, { statusBreakdown: b }) => ({
      submitted: sum.submitted + b.submitted,
      acknowledged: sum.acknowledged + b.acknowledged,
      pending: sum.pending + b.pending,
      overdue: sum.overdue + b.overdue,
    }),
    { submitted: 0, acknowledged: 0, pending: 0, overdue: 0 },
  )
  const expected = courses.reduce((n, c) => n + c.expected, 0)
  const percent = expected ? Math.round((breakdown.submitted / expected) * 100) : 0
  return <SubmissionSummary breakdown={breakdown} percent={percent} expected={expected} studentCount={studentCount} />
}

function NeedsAttention({ courses }: { courses: TaughtCourse[] }) {
  const issues = courses
    .filter(({ statusBreakdown: b }) => b.overdue || b.acknowledged)
    .sort((a, b) => b.statusBreakdown.overdue - a.statusBreakdown.overdue || b.statusBreakdown.acknowledged - a.statusBreakdown.acknowledged)
  return (
    <section>
      <h2 className="section-heading mb-3">Needs attention</h2>
      {!issues.length ? (
        <p className="text-muted">No overdue work or unfinished confirmations.</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {issues.map((course) => (
            <li key={course.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                <CourseCode code={course.code} />
                <span className="font-semibold">{course.title}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 max-sm:order-last max-sm:w-full">
                {course.statusBreakdown.overdue > 0 && <StatusBadge status="OVERDUE" count={course.statusBreakdown.overdue} />}
                {course.statusBreakdown.acknowledged > 0 && <StatusBadge status="ACKNOWLEDGED" count={course.statusBreakdown.acknowledged} />}
              </div>
              <Button asChild variant="ghost" size="sm" className="text-indigo-600">
                <Link to={`/professor/courses/${course.id}`} aria-label={`Review ${course.title}`}>Review <ArrowRight /></Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function TaughtCourseCard({ course }: { course: TaughtCourse }) {
  const stats = [
    { value: course.studentCount, label: course.studentCount === 1 ? 'student' : 'students' },
    { value: course.groupCount, label: course.groupCount === 1 ? 'group' : 'groups' },
    { value: course.assignmentCount, label: course.assignmentCount === 1 ? 'assignment' : 'assignments' },
  ]
  return (
    <CourseCard course={course} to={`/professor/courses/${course.id}`}>
      <ul className="mb-5 flex flex-wrap gap-x-4 gap-y-1 text-muted">
        {stats.map(({ value, label }) => (
          <li key={label}><span className="font-semibold text-ink">{value}</span> {label}</li>
        ))}
      </ul>
      <div className="mt-auto">
        <CourseProgress submitted={course.submitted} total={course.expected} percent={course.completionRate} />
        <p className="mt-4 flex flex-wrap items-center gap-2 text-[13px] text-muted">
          {course.nextDueDate ? (
            <>
              Next deadline {formatRelative(course.nextDueDate)}
              <time className="ml-auto font-medium text-ink" dateTime={course.nextDueDate}>{formatShortDate(course.nextDueDate)}</time>
            </>
          ) : 'No deadlines ahead'}
        </p>
      </div>
    </CourseCard>
  )
}
