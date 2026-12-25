import { CircleCheck } from 'lucide-react'
import { Mono, Panel } from '@/components/ui/misc'
import type { StatusBreakdown } from '@/lib/types'
import { StatusBreakdownBar } from './charts'

interface SummaryProps {
  breakdown: StatusBreakdown
  percent: number
  expected: number
  studentCount?: number
}

export function SubmissionSummary({ breakdown, percent, expected, studentCount }: SummaryProps) {
  return (
    <Panel className="grid overflow-hidden md:grid-cols-[minmax(320px,35%)_minmax(0,1fr)]">
      <div className="flex items-center gap-5 bg-navy p-5 text-white sm:p-7">
        <div className="relative grid size-24 shrink-0 place-items-center xl:size-28">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100" fill="none" strokeWidth="8" aria-hidden>
            <circle cx="50" cy="50" r="45" stroke="#37496c" />
            {expected > 0 && <circle cx="50" cy="50" r="45" pathLength="100" strokeDasharray={`${percent} 100`} stroke="#53d3ad" strokeLinecap={percent ? 'round' : 'butt'} />}
          </svg>
          <span className="text-2xl font-bold tabular-nums">{expected ? `${percent}%` : '—'}</span>
        </div>
        <div>
          <h2 className="flex items-center gap-1.5 font-medium text-slate-100">
            {studentCount === undefined ? 'Overall completion' : (
              <><CircleCheck className="size-4 shrink-0 text-emerald-300" aria-hidden />Submitted</>
            )}
          </h2>
          <Mono className="mt-1 block text-3xl font-bold">{breakdown.submitted}<span className="text-xl text-slate-300">/{expected}</span></Mono>
          <p className="mt-2 text-[13px] text-slate-200">
            {studentCount === undefined ? 'submissions confirmed' : (
              <>{studentCount} {studentCount === 1 ? 'student' : 'students'}</>
            )}
          </p>
        </div>
      </div>
      <div className="min-w-0 p-5 sm:p-6">
        <h2 className="section-heading mb-4">
          {studentCount === undefined ? 'Submission status' : 'Submission status across courses'}
        </h2>
        <StatusBreakdownBar breakdown={breakdown} />
      </div>
    </Panel>
  )
}
