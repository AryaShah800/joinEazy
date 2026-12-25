import { ArrowRight, BookOpen, CalendarDays, Crown, GraduationCap, Plus, UsersRound } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { useCurrentUser } from '@/auth/context'
import { DateTile } from '@/components/Activity'
import { PageHeader } from '@/components/layout/AppShell'
import { LoadError } from '@/components/PageState'
import { SegmentedProgress, StatusBadge, TypeBadge } from '@/components/status'
import { Button } from '@/components/ui/button'
import { EmptyState, Mono, Panel, Skeleton } from '@/components/ui/misc'
import { useEnroll, useStudentCourses } from '@/features/student/queries'
import { ApiError } from '@/lib/api'
import { formatRelative } from '@/lib/format'
import type { Course, StudentCourseCard } from '@/lib/types'

const byDueDate = (a: { dueDate: string }, b: { dueDate: string }) => Date.parse(a.dueDate) - Date.parse(b.dueDate)

export function StudentCoursesPage() {
  const user = useCurrentUser()
  const { data, isPending, isError, error, refetch } = useStudentCourses()
  const open = data?.courses.reduce((n, c) => n + c.totals.assigned - c.totals.submitted, 0) ?? 0

  return (
    <>
      <PageHeader
        title={`Hi, ${user.fullName.split(' ')[0]}`}
        description={
          data?.courses.length
            ? open
              ? `${open} ${open === 1 ? 'assignment' : 'assignments'} left across ${data.courses.length} ${data.courses.length === 1 ? 'course' : 'courses'}.`
              : 'Everything is submitted. Nice work.'
            : undefined
        }
      />
      {isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-60 rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <LoadError error={error} what="course list" home="/student" onRetry={refetch} />
      ) : (
        <div className="space-y-9">
          {data.courses.length ? (
            <section aria-labelledby="my-courses">
              <h2 id="my-courses" className="section-heading mb-4"><BookOpen />My courses</h2>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.courses.map((course, i) => (
                  <li key={course.id} className="animate-rise" style={{ animationDelay: `${i * 60}ms` }}>
                    <CourseCard course={course} />
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <Panel>
              <EmptyState icon={<GraduationCap />} title="Enrol in your first course">
                Pick a course below. Its assignments show up here as soon as you enrol.
              </EmptyState>
            </Panel>
          )}
          <Upcoming courses={data.courses} />
          {data.available.length > 0 && (
            <section aria-labelledby="available-courses">
              <h2 id="available-courses" className="section-heading mb-4"><Plus />Available courses</h2>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.available.map((course) => (
                  <li key={course.id}><AvailableCourse course={course} /></li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </>
  )
}

function CourseCard({ course }: { course: StudentCourseCard }) {
  const { totals, group } = course
  const ordered = [...course.assignments].sort(byDueDate)
  const next = ordered.find((a) => a.status !== 'SUBMITTED')
  return (
    <Link
      to={`/student/courses/${course.id}`}
      className="group flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-xs transition-[border-color,box-shadow,translate] duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-[0_12px_28px_-14px_#3730a338]"
    >
      <div className="flex items-center justify-between gap-3">
        <Mono className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">{course.code}</Mono>
        <ArrowRight className="size-4 text-slate-400 transition-[translate,color] group-hover:translate-x-0.5 group-hover:text-indigo-600" aria-hidden />
      </div>
      <h3 className="mt-3 text-lg leading-snug font-semibold tracking-tight">{course.title}</h3>
      <p className="mt-0.5 text-[13px] text-muted">{course.professor.fullName}</p>
      <p className="mt-3 flex items-center gap-1.5 text-[13px] text-slate-700">
        {group?.memberRole === 'LEADER' ? (
          <><Crown className="size-4 text-amber-500" aria-hidden />You lead {group.name}</>
        ) : (
          <><UsersRound className="size-4 text-slate-400" aria-hidden />{group ? `Member of ${group.name}` : 'No group yet'}</>
        )}
      </p>
      <div className="mt-auto pt-5">
        <div className="mb-2 flex items-baseline justify-between text-[13px]">
          <span className="text-muted"><Mono className="font-medium text-ink">{totals.submitted}/{totals.assigned}</Mono> submitted</span>
          <Mono className="text-xs text-muted">{totals.percent}%</Mono>
        </div>
        <SegmentedProgress segments={ordered.map((a) => ({ key: a.id, label: a.title, status: a.status }))} />
        <p className="mt-3 truncate text-[13px] text-muted">
          {next ? (
            <>
              <span className={next.status === 'OVERDUE' ? 'font-medium text-rose-600' : 'font-medium text-slate-700'}>
                {next.status === 'OVERDUE' ? 'Overdue' : `Due ${formatRelative(next.dueDate)}`}
              </span>{' '}
              · {next.title}
            </>
          ) : totals.assigned ? 'All caught up' : 'No assignments yet'}
        </p>
      </div>
    </Link>
  )
}

function Upcoming({ courses }: { courses: StudentCourseCard[] }) {
  const items = courses
    .flatMap((course) => course.assignments.map((a) => ({ ...a, code: course.code })))
    .filter((a) => a.status !== 'SUBMITTED')
    .sort(byDueDate)
    .slice(0, 5)
  if (!items.length) return null
  return (
    <section aria-labelledby="upcoming">
      <h2 id="upcoming" className="section-heading mb-4"><CalendarDays />Next deadlines</h2>
      <Panel>
        <ul className="divide-y divide-line">
          {items.map((a) => (
            <li key={a.id}>
              <Link to={`/student/assignments/${a.id}`} className="flex items-center gap-4 px-4 py-3.5 transition-colors first:rounded-t-2xl hover:bg-slate-50 sm:px-5">
                <DateTile iso={a.dueDate} />
                <span className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <span className="min-w-0">
                    <span className="block font-semibold">{a.title}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                      <Mono className="text-xs">{a.code}</Mono>
                      <TypeBadge type={a.submissionType} />
                      Due {formatRelative(a.dueDate)}
                    </span>
                  </span>
                  <StatusBadge status={a.status} isLate={a.isLate} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </section>
  )
}

function AvailableCourse({ course }: { course: Course }) {
  const enroll = useEnroll()
  return (
    <div className="flex h-full flex-col rounded-2xl border border-dashed border-slate-300 bg-white/60 p-5">
      <Mono className="w-fit rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">{course.code}</Mono>
      <h3 className="mt-3 text-lg leading-snug font-semibold tracking-tight">{course.title}</h3>
      <p className="mt-0.5 text-[13px] text-muted">
        {course.professor.fullName} · {course.studentCount} {course.studentCount === 1 ? 'student' : 'students'}
      </p>
      <p className="mt-3 mb-5 text-[13px] leading-relaxed text-slate-600">{course.description}</p>
      <Button
        variant="secondary"
        size="sm"
        className="mt-auto w-fit"
        aria-label={`Enrol in ${course.title}`}
        loading={enroll.isPending}
        onClick={() =>
          enroll.mutate(course.id, {
            onSuccess: () => toast.success(`You’re enrolled in ${course.title}.`),
            onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Couldn’t enrol. Try again.'),
          })
        }
      >
        Enrol
      </Button>
    </div>
  )
}
