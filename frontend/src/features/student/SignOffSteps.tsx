import type { ReactNode } from 'react'
import { DrawnCheck } from '@/components/status'
import { Mono } from '@/components/ui/misc'
import { formatDateTime } from '@/lib/format'
import type { StudentAssignment } from '@/lib/types'
import { cn } from '@/lib/utils'

export function CompletionSeal() {
  return (
    <div className="relative grid size-16 shrink-0 animate-pop place-items-center" aria-hidden>
      <svg className="absolute inset-0 size-full text-emerald-700" viewBox="0 0 64 64" fill="currentColor">
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x="10" y="10" width="44" height="44" rx="5" transform={`rotate(${i * 15} 32 32)`} />
        ))}
        <circle cx="32" cy="32" r="24" fill="none" stroke="#a7f3d0" strokeWidth="1.5" />
      </svg>
      <DrawnCheck className="relative size-11 bg-transparent" />
    </div>
  )
}

export function SignOffSteps({ submission, action }: { submission: StudentAssignment['submission']; action?: ReactNode }) {
  const steps = [
    { label: 'Upload acknowledged', todo: 'OneDrive upload', at: submission.acknowledgedAt, by: submission.acknowledgedBy },
    { label: 'Submission confirmed', todo: 'Final sign-off', at: submission.confirmedAt, by: submission.confirmedBy },
  ]
  const uploadReady = submission.canSubmit ? submission.acknowledgedByMe : submission.acknowledgedAt
  const current = uploadReady ? 1 : 0
  return (
    <ol className="px-5 py-6 sm:px-7">
      {steps.map(({ label, todo, at, by }, i) => {
        const active = submission.status !== 'SUBMITTED' && i === current
        const complete = at && !active
        return (
          <li key={label} aria-current={active ? 'step' : undefined} className="relative flex gap-4 first:pb-7">
            {i === 0 && (
              <span aria-hidden className={cn('absolute top-9 bottom-0 left-[17px] w-0.5', complete ? 'bg-emerald-400' : 'bg-slate-200')} />
            )}
            {complete ? <DrawnCheck className="relative size-9" /> : (
              <span className={cn('relative grid size-9 shrink-0 place-items-center rounded-full font-mono text-sm font-semibold',
                active ? 'bg-indigo-600 text-white ring-4 ring-indigo-100' : 'border border-line bg-page text-muted')}>
                {i + 1}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className={cn('text-base font-semibold tracking-tight', active && 'text-indigo-700')}>{complete ? label : todo}</p>
              {complete && (
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                  {by?.fullName}
                  <Mono className="text-xs"><time dateTime={at}>{formatDateTime(at)}</time></Mono>
                </p>
              )}
              {active && action}
              {!active && !complete && <p className="mt-1 text-[13px] text-muted">After the upload is acknowledged</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
