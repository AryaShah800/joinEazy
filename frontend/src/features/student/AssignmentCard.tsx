import { ExternalLink, UsersRound } from 'lucide-react'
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
    <article className="rounded-xl border border-line bg-white p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-ink">{assignment.title}</h3>
          <div className="mt-1 text-sm">
            <DueDate iso={assignment.dueDate} status={submission.status} />
          </div>
        </div>
        <StatusBadge status={submission.status} isLate={submission.isLate} className="shrink-0" />
      </div>

      <p className="mt-3 max-w-prose text-sm text-slate-600">{assignment.description}</p>

      <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
        <SubmissionNote assignment={assignment} />
        <div className="flex flex-wrap gap-2">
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
              {submission.acknowledgedByMe ? 'Finish confirmation' : 'Confirm submission'}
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
  return <p className="text-sm text-muted">Not submitted yet.</p>
}
