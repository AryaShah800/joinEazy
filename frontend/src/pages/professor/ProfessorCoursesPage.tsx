import { ArrowRight, BookOpen, CalendarDays, ClipboardList, GraduationCap, Plus, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useCurrentUser } from '@/auth/context'
import { PageHeader } from '@/components/layout/AppShell'
import { LoadError } from '@/components/PageState'
import { Button } from '@/components/ui/button'
import { EmptyState, Mono, Panel, Skeleton } from '@/components/ui/misc'
import { StatusBreakdownBar, StatusShareBar } from '@/features/professor/charts'
import { CourseFormDialog } from '@/features/professor/CourseFormDialog'
import { useTaughtCourses } from '@/features/professor/queries'
import { formatRelative } from '@/lib/format'
import type { StatusBreakdown, TaughtCourse, TaughtCourses } from '@/lib/types'

export function ProfessorCoursesPage() {
  const user = useCurrentUser()
  const { data, isPending, isError, error, refetch } = useTaughtCourses()
  const [creating, setCreating] = useState(false)
  const newCourse = <Button onClick={() => setCreating(true)}><Plus />New course</Button>

  return (
    <>
      <PageHeader title="Courses you teach" description={user.fullName} actions={newCourse} />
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
          <ul className="grid gap-4 md:grid-cols-2">
            {data.courses.map((course, i) => (
              <li key={course.id} className="animate-rise" style={{ animationDelay: `${i * 60}ms` }}>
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
  return (
    <Panel className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[auto_1fr] lg:items-center lg:gap-10">
      <dl className="flex gap-10">
        <div>
          <dt className="text-muted">Students</dt>
          <dd className="mt-1 text-4xl font-bold tracking-[-0.04em]">{studentCount}</dd>
        </div>
        <div>
          <dt className="text-muted">Submitted</dt>
          <dd className="mt-1 text-4xl font-bold tracking-[-0.04em]">
            {breakdown.submitted}<span className="text-xl font-semibold text-slate-400">/{expected}</span>
          </dd>
        </div>
      </dl>
      <div className="min-w-0 lg:border-l lg:border-line lg:pl-10">
        <h2 className="mb-3 font-semibold">Submission status across your courses</h2>
        <StatusBreakdownBar breakdown={breakdown} />
      </div>
    </Panel>
  )
}

function CourseCard({ course }: { course: TaughtCourse }) {
  const stats = [
    { icon: GraduationCap, value: course.studentCount, label: course.studentCount === 1 ? 'student' : 'students' },
    { icon: UsersRound, value: course.groupCount, label: course.groupCount === 1 ? 'group' : 'groups' },
    { icon: ClipboardList, value: course.assignmentCount, label: course.assignmentCount === 1 ? 'assignment' : 'assignments' },
  ]
  return (
    <Link
      to={`/professor/courses/${course.id}`}
      className="group flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-xs transition-[border-color,box-shadow,translate] duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-[0_12px_28px_-14px_#3730a338] sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <Mono className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">{course.code}</Mono>
        <ArrowRight className="size-4 text-slate-400 transition-[translate,color] group-hover:translate-x-0.5 group-hover:text-indigo-600" aria-hidden />
      </div>
      <h2 className="mt-3 text-xl leading-snug font-semibold tracking-tight">{course.title}</h2>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-muted">
        {stats.map(({ icon: Icon, value, label }) => (
          <li key={label} className="flex items-center gap-1.5">
            <Icon className="size-4 text-slate-400" aria-hidden />
            <span><span className="font-semibold text-ink">{value}</span> {label}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-6">
        <div className="mb-2 flex items-baseline justify-between text-[13px]">
          <span className="text-muted"><Mono className="font-medium text-ink">{course.submitted}/{course.expected}</Mono> submitted</span>
          <Mono className="text-xs text-muted">{course.completionRate}%</Mono>
        </div>
        <StatusShareBar breakdown={course.statusBreakdown} />
        <p className="mt-3 flex items-center gap-1.5 text-[13px] text-muted">
          <CalendarDays className="size-4 text-slate-400" aria-hidden />
          {course.nextDueDate ? `Next deadline ${formatRelative(course.nextDueDate)}` : 'No deadlines ahead'}
          {course.statusBreakdown.overdue > 0 && <span className="ml-auto font-medium text-rose-600">{course.statusBreakdown.overdue} overdue</span>}
        </p>
      </div>
    </Link>
  )
}
