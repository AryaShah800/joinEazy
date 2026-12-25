import { ArrowRight, BookOpen, CalendarDays, ClipboardList, GraduationCap, ListChecks, Plus, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useCurrentUser } from '@/auth/context'
import { CourseCover, CourseMark } from '@/components/CourseIdentity'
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
          <Skeleton className="h-36 rounded-2xl" />
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-64 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        </div>
      ) : isError ? (
        <LoadError error={error} what="course list" home="/professor" onRetry={refetch} />
      ) : data.courses.length === 0 ? (
        <Panel>
          <EmptyState icon={<BookOpen />} title="Create your first course" action={newCourse}>
            Students can enrol as soon as it exists. Then add assignments for groups or individuals.
          </EmptyState>
        </Panel>
      ) : (
        <div className="space-y-6">
          <Summary data={data} />
          <NeedsAttention courses={data.courses} />
          <ul className="grid gap-4 md:grid-cols-2">
            {data.courses.map((course, i) => (
              <li key={course.id} className="animate-rise" style={{ animationDelay: `${Math.min(i, 3) * 40}ms` }}>
                <CourseCard course={course} />
              </li>
            ))}
          </ul>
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
      <h2 className="section-heading mb-3"><ListChecks />Needs attention</h2>
      {!issues.length ? (
        <p className="text-muted">No overdue work or unfinished confirmations.</p>
      ) : (
        <ul className="surface divide-y divide-line">
          {issues.map((course) => (
            <li key={course.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3.5">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <CourseMark code={course.code} className="size-8" />
                <span className="font-semibold">{course.title}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 max-sm:order-last max-sm:w-full">
                {course.statusBreakdown.overdue > 0 && <StatusBadge status="OVERDUE" count={course.statusBreakdown.overdue} />}
                {course.statusBreakdown.acknowledged > 0 && <StatusBadge status="ACKNOWLEDGED" count={course.statusBreakdown.acknowledged} />}
              </div>
              <Button asChild variant="ghost" size="sm" className="text-indigo-700">
                <Link to={`/professor/courses/${course.id}`} aria-label={`Review ${course.title}`}>Review <ArrowRight /></Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function CourseCard({ course }: { course: TaughtCourse }) {
  const stats = [
    { icon: GraduationCap, value: course.studentCount, label: course.studentCount === 1 ? 'student' : 'students' },
    { icon: UsersRound, value: course.groupCount, label: course.groupCount === 1 ? 'group' : 'groups' },
    { icon: ClipboardList, value: course.assignmentCount, label: course.assignmentCount === 1 ? 'assignment' : 'assignments' },
  ]
  return (
    <Link to={`/professor/courses/${course.id}`} className="group surface course-card">
      <CourseCover course={course} professor />
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 p-5 text-[13px] text-muted">
        {stats.map(({ icon: Icon, value, label }) => (
          <li key={label} className="flex items-center gap-1.5">
            <Icon className="size-4 text-slate-400" aria-hidden />
            <span><span className="font-semibold text-ink">{value}</span> {label}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto px-5 pb-4">
        <CourseProgress submitted={course.submitted} total={course.expected} percent={course.completionRate} />
        <p className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-3.5 text-[13px] text-muted">
          <CalendarDays className="size-4" aria-hidden />
          {course.nextDueDate ? (
            <>
              Next deadline {formatRelative(course.nextDueDate)}
              <time className="ml-auto font-mono text-xs font-semibold text-ink" dateTime={course.nextDueDate}>{formatShortDate(course.nextDueDate)}</time>
            </>
          ) : 'No deadlines ahead'}
        </p>
      </div>
    </Link>
  )
}
