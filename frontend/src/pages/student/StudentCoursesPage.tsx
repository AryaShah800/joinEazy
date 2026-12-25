import { ArrowRight, BookOpen, CalendarClock, CalendarDays, Crown, GraduationCap, Plus, UsersRound } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { useCurrentUser } from '@/auth/context'
import { DateTile } from '@/components/Activity'
import { CourseCover, CourseMark } from '@/components/CourseIdentity'
import { CourseProgress } from '@/components/CourseProgress'
import { PageHeader } from '@/components/layout/AppShell'
import { LoadError } from '@/components/PageState'
import { StatusBadge, TypeBadge } from '@/components/status'
import { Button } from '@/components/ui/button'
import { EmptyState, Mono, Panel, Skeleton } from '@/components/ui/misc'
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
        showDate
        description={
          data?.courses.length
            ? open
              ? `${open} ${open === 1 ? 'assignment' : 'assignments'} left across ${data.courses.length} ${data.courses.length === 1 ? 'course' : 'courses'}.`
              : 'Everything is submitted. Nice work.'
            : undefined
        }
      />
      {isPending ? (
        <div className="space-y-6" aria-busy="true">
          <Skeleton className="h-56 rounded-2xl" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-56 rounded-2xl" />)}
          </div>
        </div>
      ) : isError ? (
        <LoadError error={error} what="course list" home="/student" onRetry={refetch} />
      ) : (
        <div className="space-y-8">
          {next && <UpNext item={next} />}
          {data.courses.length ? (
            <section aria-labelledby="my-courses">
              <h2 id="my-courses" className="section-heading mb-4"><BookOpen />My courses</h2>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.courses.map((course, i) => (
                  <li key={course.id} className="animate-rise" style={{ animationDelay: `${Math.min(i, 3) * 40}ms` }}>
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
          <Upcoming items={remaining.slice(0, 5)} />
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

function UpNext({ item }: { item: Deadline }) {
  return (
    <section aria-labelledby="up-next" className="on-dark relative isolate overflow-hidden rounded-[20px] bg-navy p-5 text-white shadow-md sm:p-7">
      <img src="/campus.svg" alt="" className="pointer-events-none absolute -right-11 bottom-0 -z-10 w-48 max-[370px]:w-36 sm:-right-5 sm:w-[43%] sm:max-w-[460px]" />
      <div className="sm:w-[59%]">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="up-next" className="eyebrow text-[#ffd1aa]">Up next</h2>
          <StatusBadge status={item.status} />
        </div>
        <h3 id="next-title" className="mt-3 text-[27px] leading-tight font-bold tracking-[-0.04em] sm:text-[32px]">{item.title}</h3>
        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-200">
          <Mono className="font-semibold">{item.course.code}</Mono>
          <span>{item.course.title}</span>
          <TypeBadge type={item.submissionType} className="bg-white/10 text-white" />
        </div>
        <div className="mt-4 flex flex-col-reverse gap-4 sm:mt-6 sm:flex-row sm:items-center sm:gap-5">
          <Button asChild variant="secondary" size="lg" className="w-fit shrink-0 border-white max-sm:px-3">
            <Link to={`/student/assignments/${item.id}`} aria-describedby="next-title">Open assignment <ArrowRight /></Link>
          </Button>
          <div className="flex items-start gap-2">
            <CalendarClock className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div>
              <p className="font-semibold">Due {formatRelative(item.dueDate)}</p>
              <time className="font-mono text-xs text-slate-200" dateTime={item.dueDate}>{formatDateTime(item.dueDate)}</time>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function CourseCard({ course }: { course: StudentCourseCard }) {
  const { totals, group } = course
  return (
    <Link to={`/student/courses/${course.id}`} className="group surface course-card">
      <CourseCover course={course} />
      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <p className="flex items-center gap-2 text-[13px] font-medium text-slate-700">
          {group?.memberRole === 'LEADER' ? (
            <><Crown className="size-4 shrink-0 text-muted" aria-hidden />You lead {group.name}</>
          ) : (
            <><UsersRound className="size-4 shrink-0 text-muted" aria-hidden />{group ? `Member of ${group.name}` : 'No group yet'}</>
          )}
        </p>
        <CourseProgress submitted={totals.submitted} total={totals.assigned} percent={totals.percent} />
      </div>
    </Link>
  )
}

function Upcoming({ items }: { items: Deadline[] }) {
  if (!items.length) return null
  return (
    <section aria-labelledby="upcoming">
      <h2 id="upcoming" className="section-heading mb-4"><CalendarDays />Next deadlines</h2>
      <Panel>
        <ul className="divide-y divide-line">
          {items.map((a) => (
            <li key={a.id}>
              <Link to={`/student/assignments/${a.id}`} className="flex items-center gap-4 px-4 py-3.5 transition-colors rounded-xl hover:bg-indigo-50/60 sm:px-5">
                <DateTile iso={a.dueDate} />
                <span className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <span className="min-w-0">
                    <span className="block font-semibold">{a.title}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                      <Mono className="text-xs">{a.course.code}</Mono>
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
      <div className="flex items-center gap-2">
        <CourseMark code={course.code} />
        <Mono className="font-semibold">{course.code}</Mono>
      </div>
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
