import { ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Course } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Mono } from './ui/misc'

const motifs = [
  'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5V19',
  'M2 21 12 3l10 18zM7 21l7.5-13.5M12 21l5-9',
  'M2 20h20M4 16V9h3v7zM11 16V3h3v13zM18 16v-5h3v5z',
  'M3 7a9 4 0 1 0 18 0 9 4 0 1 0-18 0v10a9 4 0 0 0 18 0V7M3 12a9 4 0 0 0 18 0',
  'M12 2 1 8l11 6 11-6zM2 12l10 5.5L22 12M2 16l10 5.5L22 16',
  'M12 2v20M2 12h20M5 5l14 14M19 5 5 19M8 3l8 18M3 8l18 8M16 3 8 21M3 16l18-8',
  'M3 21V10a9 9 0 0 1 18 0v11M7 21V10a5 5 0 0 1 10 0v11M11 21V10a1 1 0 0 1 2 0v11',
  'M3 10V3h7v7zM14 10V3h7v7zM3 21v-7h7v7zM14 21v-7h7v7z',
]

const tones = ['course-blue', 'course-slate', 'course-ocean', 'course-violet']

function identity(code: string) {
  let hash = 0
  for (const char of code.toUpperCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return { tone: tones[hash % tones.length], motif: motifs[(hash >>> 4) % motifs.length] }
}

export function CourseMark({ code, className }: { code: string; className?: string }) {
  const { tone, motif } = identity(code)
  return (
    <span aria-hidden className={cn(tone, 'grid size-9 shrink-0 place-items-center rounded-[10px] bg-(--accent) text-white shadow-xs', className)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-3/5">
        <path d={motif} />
      </svg>
    </span>
  )
}

function Pattern({ code }: { code: string }) {
  const { motif } = identity(code)
  return (
    <svg aria-hidden viewBox="0 0 160 140" className="pointer-events-none absolute -top-5 -right-7 -z-10 w-44 -rotate-12 fill-none stroke-current opacity-[0.15]">
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} transform={`translate(80 70) scale(${1.6 + i * 0.88}) translate(-12 -12)`}>
          <path d={motif} vectorEffect="non-scaling-stroke" />
        </g>
      ))}
    </svg>
  )
}

export function CourseCover({ course, professor = false }: { course: Course; professor?: boolean }) {
  const Heading = professor ? 'h2' : 'h3'
  return (
    <div className={cn('course-cover', identity(course.code).tone)}>
      <Pattern code={course.code} />
      <div className="flex items-center gap-3">
        <CourseMark code={course.code} />
        <Mono className="font-bold">{course.code}</Mono>
        <ArrowUpRight className="ml-auto size-7 rounded-full bg-white p-1.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
      </div>
      <Heading className="mt-3 text-xl leading-tight font-bold tracking-[-0.035em] text-ink">{course.title}</Heading>
      {!professor && <p className="mt-1 text-[13px] text-slate-700">{course.professor.fullName}</p>}
    </div>
  )
}

export function CourseHeader({ course, description, actions }: { course: Course; description: string; actions?: ReactNode }) {
  return (
    <header className={cn('course-cover mb-5 flex flex-col gap-4 rounded-2xl sm:flex-row sm:items-center sm:p-7', identity(course.code).tone)}>
      <Pattern code={course.code} />
      <CourseMark code={course.code} className="size-12 rounded-2xl sm:size-16" />
      <div className="min-w-0 flex-1">
        <Mono className="font-bold">{course.code}</Mono>
        <h1 className="my-1 text-[26px] leading-tight font-bold tracking-[-0.04em] text-ink sm:text-[32px]">{course.title}</h1>
        <p className="text-slate-700">{description}</p>
      </div>
      {actions}
    </header>
  )
}
