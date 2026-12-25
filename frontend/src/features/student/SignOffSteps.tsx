import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { Mono } from '@/components/ui/misc'
import { formatDateTime } from '@/lib/format'
import type { StudentAssignment } from '@/lib/types'
import { cn } from '@/lib/utils'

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
              <span aria-hidden className={cn('absolute top-9 bottom-0 left-[17px] w-0.5', complete ? 'bg-submitted' : 'bg-slate-200')} />
            )}
            <span aria-hidden className={cn('relative grid size-9 shrink-0 place-items-center rounded-full font-semibold',
              complete ? 'bg-emerald-700 text-white' : active ? 'bg-indigo-600 text-white' : 'border border-slate-500 text-muted')}>
              {complete ? <Check size={18} /> : i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold">{complete ? label : todo}</p>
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
