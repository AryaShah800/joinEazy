import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { useCurrentUser } from '@/auth/context'
import { DeadlineDate } from '@/components/Activity'
import { CourseCard, CourseCode } from '@/components/CourseIdentity'
import { CourseProgress } from '@/components/CourseProgress'
import { PageHeader } from '@/components/layout/AppShell'
import { LoadError } from '@/components/PageState'
import { StatusBadge, WorkType } from '@/components/status'
import { Button } from '@/components/ui/button'
import { EmptyState, Skeleton } from '@/components/ui/misc'
import { useEnroll, useStudentCourses } from '@/features/student/queries'
import { ApiError } from '@/lib/api'
import { formatDateTime, formatRelative } from '@/lib/format'
import type { Course, StudentCourseCard } from '@/lib/types'

type Deadline = StudentCourseCard['assignments'][number] & { course: StudentCourseCard }

const byDueDate = (a: { dueDate: string }, b: { dueDate: string }) => Date.parse(a.dueDate) - Date.parse(b.dueDate)

export function StudentCoursesPage() {
  const user = useCurrentUser()
  const { data, isPending, isError, error, refetch } = useStudentCourses()
  const [next, ...remaining] = (data?.courses ?? [])
    .flatMap((course) => course.assignments.map((a) => ({ ...a, course })))
    .filter((a) => a.status !== 'SUBMITTED' && a.status !== 'NOT_ASSIGNED')
    .sort(byDueDate)
  const open = data?.courses.reduce((n, c) => n + c.totals.assigned - c.totals.submitted, 0) ?? 0

  return (
    <>
      <PageHeader
        title={`Hi, ${user.fullName.split(' ')[0]}`}
        tabTitle="My courses"
        showDate
        description={
          data?.courses.length
            ? open
              ? `${open} ${open === 1 ? 'assignment' : 'assignments'} left across ${data.courses.length} ${data.courses.length === 1 ? 'course' : 'courses'}.`
              : 'All assignments submitted.'
            : undefined
        }
      />
      {isPending ? (
        <div className="space-y-6" aria-busy="true">
          <Skeleton className="h-48" />
          <Skeleton className="h-96" />
        </div>
      ) : isError ? (
        <LoadError error={error} what="course list" home="/student" onRetry={refetch} />
      ) : (
        <div className="space-y-9 sm:space-y-10">
          {next && <UpNext item={next} />}
          {data.courses.length ? (
            <section aria-labelledby="my-courses">
              <h2 id="my-courses" className="section-heading mb-3">My courses</h2>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.courses.map((course) => (
                  <li key={course.id}><EnrolledCourse course={course} /></li>
                ))}
              </ul>
            </section>
          ) : (
            <EmptyState title="Enrol in your first course">
              Choose a course below to see its assignments.
            </EmptyState>
          )}
          <Upcoming items={remaining.slice(0, 5)} />
          {data.available.length > 0 && (
            <section aria-labelledby="available-courses">
              <h2 id="available-courses" className="section-heading mb-3">Available courses</h2>
              <ul className="divide-y divide-line border-y border-line">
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

function UpNext({ item }: { item: Deadline }) {
  return (
    <section aria-labelledby="up-next" className="on-dark grid items-center gap-5 rounded-lg bg-navy p-5 text-white sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-8 sm:px-8 sm:py-7">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="up-next" className="font-medium text-slate-200">Up next</h2>
          <StatusBadge status={item.status} isLate={item.isLate} />
        </div>
        <h3 id="next-title" className="mt-3 text-[28px] leading-tight font-bold sm:text-4xl xl:text-[40px]">{item.title}</h3>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-200">
          <CourseCode code={item.course.code} />
          <span>{item.course.title}</span>
          <WorkType type={item.submissionType} />
        </div>
      </div>
      <div className="border-white/25 max-sm:border-t max-sm:pt-4 sm:border-l sm:pl-8">
        <p className="text-base font-semibold">Due {formatRelative(item.dueDate)}</p>
        <time className="mt-1 block font-mono text-[13px] text-slate-200" dateTime={item.dueDate}>{formatDateTime(item.dueDate)}</time>
        <Button asChild variant="secondary" size="lg" className="mt-4 w-full border-white">
          <Link to={`/student/assignments/${item.id}`} aria-describedby="next-title">Open assignment <ArrowRight /></Link>
        </Button>
      </div>
    </section>
  )
}

function EnrolledCourse({ course }: { course: StudentCourseCard }) {
  const { totals, group } = course
  return (
    <CourseCard course={course} to={`/student/courses/${course.id}`} showProfessor>
      <p className="mb-5 text-slate-700">
        {group?.memberRole === 'LEADER' ? `You lead ${group.name}` : group ? `Member of ${group.name}` : 'No group yet'}
      </p>
      <div className="mt-auto">
        <CourseProgress submitted={totals.submitted} total={totals.assigned} percent={totals.percent} />
      </div>
    </CourseCard>
  )
}

function Upcoming({ items }: { items: Deadline[] }) {
  if (!items.length) return null
  return (
    <section aria-labelledby="upcoming" className="min-w-0">
      <h2 id="upcoming" className="section-heading mb-3">Next deadlines</h2>
      <ul className="divide-y divide-line border-y border-line">
        {items.map((a) => (
          <li key={a.id}>
            <Link to={`/student/assignments/${a.id}`} className="row-link">
              <DeadlineDate iso={a.dueDate} />
              <span className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span className="min-w-0">
                  <span className="block text-base font-semibold">{a.title}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                    <CourseCode code={a.course.code} />
                    <WorkType type={a.submissionType} />
                    Due {formatRelative(a.dueDate)}
                  </span>
                </span>
                <StatusBadge status={a.status} isLate={a.isLate} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function AvailableCourse({ course }: { course: Course }) {
  const enroll = useEnroll()
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 py-5">
      <div className="min-w-0 flex-1 basis-64">
        <CourseCode code={course.code} className="text-base" />
        <h3 className="mt-1 text-lg font-semibold">{course.title}</h3>
        <p className="mt-1 text-[13px] text-muted">
          {course.professor.fullName} · {course.studentCount} {course.studentCount === 1 ? 'student' : 'students'}
        </p>
        <p className="mt-2 max-w-prose leading-relaxed text-muted">{course.description}</p>
      </div>
      <Button
        variant="secondary"
        size="sm"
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
