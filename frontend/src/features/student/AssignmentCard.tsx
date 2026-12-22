import { Check, ChevronRight, ExternalLink, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { StatusBadge } from '@/components/status'
import { Button } from '@/components/ui/button'
import { Mono } from '@/components/ui/misc'
import { formatDateTime } from '@/lib/format'
import type { StudentAssignment } from '@/lib/types'
import { DueDate } from './DueDate'
import { SubmitDialog } from './SubmitDialog'

export function AssignmentCard({ assignment, groupName }: { assignment: StudentAssignment; groupName: string | null }) {
  const [open, setOpen] = useState(false)
  const { submission } = assignment

  return (
    <article className="rounded-2xl border border-line bg-white p-4 shadow-xs sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight">{assignment.title}</h2>
          <div className="mt-1 text-sm">
            <DueDate iso={assignment.dueDate} status={submission.status} />
          </div>
        </div>
        <StatusBadge status={submission.status} isLate={submission.isLate} className="shrink-0" />
      </div>

      <p className="mt-4 max-w-prose text-sm leading-relaxed whitespace-pre-line text-slate-600">{assignment.description}</p>

      {groupName && (
        <ol className="mt-5 flex items-center gap-3 rounded-xl bg-page px-3 py-3 text-xs font-medium sm:gap-5 sm:px-4 sm:text-sm">
          {['Confirm upload', 'Final confirmation'].map((label, i) => {
            const complete = i === 0 ? submission.acknowledgedAt : submission.confirmedAt
            const active = !complete && i === Number(!!submission.acknowledgedAt)
            return (
              <li key={label} className="flex items-center gap-2" aria-current={active ? 'step' : undefined}>
                {i > 0 && <ChevronRight size={16} className="shrink-0 text-slate-400 sm:mr-3" />}
                <span className={`grid size-6 shrink-0 place-items-center rounded-full font-mono text-xs ${complete ? 'bg-submitted text-white' : active ? 'bg-indigo-600 text-white' : 'border border-slate-300 bg-white text-muted'}`}>
                  {complete ? <><Check size={14} /><span className="sr-only">Complete</span></> : i + 1}
                </span>
                <span className={active ? 'text-indigo-700' : 'text-slate-700'}>{label}</span>
              </li>
            )
          })}
        </ol>
      )}
      {submission.status !== 'PENDING' && submission.status !== 'OVERDUE' && (
        <div className="mt-3"><SubmissionNote assignment={assignment} /></div>
      )}
      {submission.notes && <p className="mt-2 border-l-2 border-line pl-3 text-muted">{submission.notes}</p>}
      <div className="mt-5 border-t border-line pt-4">
        <div className="flex flex-wrap justify-end gap-2 max-sm:[&>*]:grow">
          <Button variant="secondary" size="sm" asChild>
            <a href={assignment.onedriveUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink />
              OneDrive folder
            </a>
          </Button>
          {submission.status === 'NO_GROUP' ? (
            <Button size="sm" asChild>
              <Link to="/student/group">
                <UsersRound />
                Join a group to submit
              </Link>
            </Button>
          ) : submission.status !== 'SUBMITTED' && groupName ? (
            <Button size="sm" onClick={() => setOpen(true)}>
              {submission.acknowledgedByMe ? 'Final confirmation' : 'Confirm upload'}
            </Button>
          ) : null}
        </div>
      </div>

      {groupName && <SubmitDialog assignment={assignment} groupName={groupName} open={open} onOpenChange={setOpen} />}
    </article>
  )
}

function SubmissionNote({ assignment }: { assignment: StudentAssignment }) {
  const { submission } = assignment
  if (submission.status === 'SUBMITTED' && submission.confirmedBy && submission.confirmedAt) {
    return (
      <p className="text-sm text-slate-600">
        Confirmed by <span className="font-medium text-ink">{submission.confirmedBy.fullName}</span> on{' '}
        <Mono>{formatDateTime(submission.confirmedAt)}</Mono>
      </p>
    )
  }
  if (submission.status === 'ACKNOWLEDGED' && submission.acknowledgedBy) {
    return (
      <p className="text-sm text-slate-600">
        {submission.acknowledgedByMe ? 'You' : submission.acknowledgedBy.fullName} confirmed the upload. Final
        confirmation pending.
      </p>
    )
  }
  if (submission.status === 'NO_GROUP') {
    return <p className="text-sm text-slate-600">Submissions are made as a group.</p>
  }
  return null
}
