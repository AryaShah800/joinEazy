import { ArrowRight, Crown, ExternalLink, Hourglass, UsersRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import { useCurrentUser } from '@/auth/context'
import { PageHeader } from '@/components/layout/AppShell'
import { BackLink, LoadError } from '@/components/PageState'
import { DrawnCheck, ProgressBar, StatusBadge, TypeBadge } from '@/components/status'
import { Button } from '@/components/ui/button'
import { Mono, Panel, Skeleton } from '@/components/ui/misc'
import { DueDate } from '@/features/student/DueDate'
import { useStudentAssignment } from '@/features/student/queries'
import { SubmitDialog } from '@/features/student/SubmitDialog'
import { formatDateTime, initials } from '@/lib/format'
import type { StudentAssignmentDetail } from '@/lib/types'
import { cn } from '@/lib/utils'

export function StudentAssignmentPage() {
  const { id = '' } = useParams()
  const { data, isPending, isError, error, refetch } = useStudentAssignment(id)

  if (isPending) {
    return (
      <>
        <Skeleton className="mb-4 h-5 w-40" />
        <Skeleton className="mb-6 h-14 w-2/3" />
        <Skeleton className="h-80 rounded-2xl" />
      </>
    )
  }
  if (isError) {
    return <><BackLink to="/student">My courses</BackLink><LoadError error={error} what="assignment" home="/student" onRetry={refetch} /></>
  }

  const { course, assignment } = data
  const { submission } = assignment
  return (
    <>
      <BackLink to={`/student/courses/${course.id}`}>{course.title}</BackLink>
      <PageHeader title={assignment.title} />
      <div className="-mt-3 mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <StatusBadge status={submission.status} isLate={submission.isLate} />
        <TypeBadge type={assignment.submissionType} />
        <DueDate iso={assignment.dueDate} status={submission.status} />
      </div>
      <div className="workspace-grid">
        <div className="space-y-5">
          <SubmissionPanel key={assignment.id} detail={data} />
          <Panel className="p-5 sm:p-6">
            <h2 className="section-heading">What to hand in</h2>
            <p className="mt-3 max-w-prose leading-relaxed whitespace-pre-line text-slate-700">{assignment.description}</p>
            <Button variant="secondary" className="mt-5" asChild>
              <a href={assignment.onedriveUrl} target="_blank" rel="noopener noreferrer"><ExternalLink />Open OneDrive folder</a>
            </Button>
          </Panel>
        </div>
        <aside>{assignment.submissionType === 'GROUP' && <GroupStatus detail={data} />}</aside>
      </div>
    </>
  )
}

const STEPS = ['Upload acknowledged', 'Submission confirmed']

function SubmissionPanel({ detail: { assignment, group } }: { detail: StudentAssignmentDetail }) {
  const [open, setOpen] = useState(false)
  const { submission, submissionType } = assignment
  const isGroup = submissionType === 'GROUP'
  const leader = group?.members.find((m) => m.memberRole === 'LEADER')
  const done = submission.status === 'SUBMITTED'
  const completed = [submission.acknowledgedAt, submission.confirmedAt]
  const people = [submission.acknowledgedBy, submission.confirmedBy]
  const percent = completed.filter(Boolean).length * 50

  // A member watching the page is told when their leader finishes.
  const wasDone = useRef(done)
  useEffect(() => {
    if (done && !wasDone.current && !submission.canSubmit) {
      toast.success(`${submission.confirmedBy?.fullName ?? 'Your leader'} submitted ${assignment.title} for your group.`)
    }
    wasDone.current = done
  }, [done, submission, assignment.title])

  return (
    <Panel className={cn('p-5 transition-colors duration-500 sm:p-6', done && 'border-emerald-200 bg-emerald-50/40')}>
      <div className="flex items-center gap-4" aria-live="polite">
        {done && <DrawnCheck />}
        <div className="min-w-0">
          <h2 className="text-lg font-semibold tracking-tight">
            {done ? (isGroup ? 'Your group has submitted' : 'You’ve submitted') : 'Submission'}
          </h2>
          <p className="mt-0.5 text-muted">{prompt()}</p>
        </div>
      </div>

      {submission.status !== 'NO_GROUP' && (
        <>
          <div className="mt-5 flex items-center gap-3">
            <ProgressBar percent={percent} label="Submission progress" className="flex-1" />
            <Mono className="text-xs text-muted">{percent}%</Mono>
          </div>
          <ol className="mt-4 grid gap-3 sm:grid-cols-2">
            {STEPS.map((label, i) => {
              const at = completed[i]
              const current = !at && (i === 0 || completed[0])
              return (
                <li
                  key={label}
                  aria-current={current ? 'step' : undefined}
                  className={cn('flex items-start gap-3 rounded-xl border p-3.5 transition-colors duration-500', at ? 'border-emerald-200 bg-white' : current ? 'border-indigo-200 bg-indigo-50/40' : 'border-line bg-white')}
                >
                  {at ? (
                    <DrawnCheck className="size-6" />
                  ) : (
                    <span className={cn('grid size-6 shrink-0 place-items-center rounded-full font-mono text-xs', current ? 'bg-indigo-600 text-white' : 'border border-slate-300 text-muted')}>{i + 1}</span>
                  )}
                  <div className="min-w-0 text-[13px]">
                    <p className="font-medium text-ink">{label}</p>
                    <p className="mt-0.5 text-muted">
                      {at ? <>{people[i]?.fullName}<Mono className="block text-xs">{formatDateTime(at)}</Mono></> : current ? 'Next step' : 'Not started'}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </>
      )}

      {submission.notes && <p className="mt-4 border-l-2 border-emerald-300 pl-3 text-slate-700">{submission.notes}</p>}

      {submission.status === 'NO_GROUP' ? (
        <Button className="mt-5" asChild>
          <Link to={`/student/courses/${assignment.courseId}?tab=group`}><UsersRound />Set up your group</Link>
        </Button>
      ) : done ? null : submission.canSubmit ? (
        <Button className="mt-5" onClick={() => setOpen(true)}>
          {submission.acknowledgedByMe ? 'Confirm submission' : 'Acknowledge upload'} <ArrowRight />
        </Button>
      ) : (
        <p className="mt-5 flex items-center gap-2 rounded-lg bg-slate-50 px-3.5 py-3 text-slate-700">
          <Hourglass className="size-4 shrink-0 text-indigo-500" aria-hidden />
          Only {leader?.fullName ?? 'your group leader'} can sign off. This page updates when they do.
        </p>
      )}
      {submission.canSubmit && (
        <SubmitDialog assignment={assignment} groupName={isGroup ? (group?.name ?? null) : null} open={open} onOpenChange={setOpen} />
      )}
    </Panel>
  )

  function prompt() {
    if (submission.status === 'NO_GROUP') return 'This is group work. Create or join a group before you can submit.'
    if (done) return submission.isLate ? 'It was confirmed after the deadline, so it’s marked late.' : 'Your professor can see it now. Nothing else to do.'
    if (submission.acknowledgedAt) return submission.canSubmit ? 'The upload is acknowledged. Confirm to finish.' : 'The upload is acknowledged. One step left.'
    return isGroup
      ? submission.canSubmit ? 'Upload your group’s work to OneDrive, then sign off for everyone.' : 'Upload your part to OneDrive. Your leader signs off for the group.'
      : 'Upload your work to OneDrive, then sign it off here.'
  }
}

/** The leader's sign-off counts for everyone, so each member's row shows the same state. */
function GroupStatus({ detail: { group, assignment } }: { detail: StudentAssignmentDetail }) {
  const user = useCurrentUser()
  if (!group) return null
  return (
    <Panel className="p-5">
      <h2 className="section-heading"><UsersRound />{group.name}</h2>
      <p className="mt-1 text-[13px] text-muted">The leader’s sign-off counts for every member.</p>
      <ul className="mt-4 space-y-3.5">
        {group.members.map((m) => (
          <li key={m.userId} className="flex items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">{initials(m.fullName)}</span>
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <p className="flex items-center gap-1.5 font-medium">
                {m.fullName}
                {m.userId === user.id && <span className="font-normal text-muted">(you)</span>}
                {m.memberRole === 'LEADER' && <Crown className="size-4 text-amber-500" aria-label="Leader" />}
              </p>
              <StatusBadge status={assignment.submission.status} />
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
