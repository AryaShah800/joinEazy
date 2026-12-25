import type { ReactNode } from 'react'
import { Check, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Mono } from '@/components/ui/misc'
import { formatDateTime } from '@/lib/format'
import type { StudentAssignment } from '@/lib/types'
import { cn } from '@/lib/utils'

export function OneDriveLink({ url }: { url: string }) {
  return (
    <Button variant="secondary" asChild>
      <a href={url} target="_blank" rel="noopener noreferrer"><ExternalLink />Open OneDrive folder</a>
    </Button>
  )
}

export function SignOffSteps({ assignment: { submission, onedriveUrl }, action }: { assignment: StudentAssignment; action?: ReactNode }) {
  const steps = [
    { label: 'Upload acknowledged', todo: 'Upload to OneDrive', at: submission.acknowledgedAt, by: submission.acknowledgedBy },
    { label: 'Submitted', todo: 'Confirm submission', at: submission.confirmedAt, by: submission.confirmedBy },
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
              {/* The second step's button carries the same words. */}
              {!(i === 1 && active && action) && <p className="text-base font-semibold">{complete ? label : todo}</p>}
              {complete && (
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                  {by?.fullName}
                  <Mono className="text-xs"><time dateTime={at}>{formatDateTime(at)}</time></Mono>
                </p>
              )}
              {i === 0 && <div className="mt-3"><OneDriveLink url={onedriveUrl} /></div>}
              {active && action && <div className={cn(i === 0 && 'mt-3')}>{action}</div>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
