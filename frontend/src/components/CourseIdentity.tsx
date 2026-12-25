import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { usePageTitle } from '@/hooks/usePageTitle'
import type { Course } from '@/lib/types'
import { cn } from '@/lib/utils'

const tones = ['course-blue', 'course-slate', 'course-ocean', 'course-violet']

function courseTone(code: string) {
  let hash = 0
  for (const char of code.toUpperCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return tones[hash % tones.length]
}

export function CourseCode({ code, className }: { code: string; className?: string }) {
  return <span className={cn('course-code', courseTone(code), className)}>{code}</span>
}

/** A course card links to its course; the solid header carries the course's own colour. */
export function CourseCard({ course, to, showProfessor = false, children }: { course: Course; to: string; showProfessor?: boolean; children: ReactNode }) {
  return (
    <Link to={to} className="group surface flex h-full flex-col overflow-hidden hover:border-slate-400">
      <div className={cn(courseTone(course.code), 'flex min-h-32 flex-col bg-(--accent) p-5 text-white')}>
        <span className="flex items-center justify-between font-bold tabular-nums">
          {course.code}
          <ArrowRight className="size-4" aria-hidden />
        </span>
        <h3 className="mt-auto pt-4 text-xl leading-snug font-semibold group-hover:underline group-hover:underline-offset-4">{course.title}</h3>
        {showProfessor && <p className="mt-1 text-[13px] text-white/90">{course.professor.fullName}</p>}
      </div>
      <div className="flex flex-1 flex-col p-5">{children}</div>
    </Link>
  )
}

export function CourseHeader({ course, description, actions }: { course: Course; description: string; actions?: ReactNode }) {
  usePageTitle(`${course.code} ${course.title}`)
  return (
    <header className="mb-6 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <CourseCode code={course.code} className="text-xl" />
        <h1 className="page-title mt-1">{course.title}</h1>
        <p className="mt-2 text-muted">{description}</p>
      </div>
      {actions}
    </header>
  )
}
