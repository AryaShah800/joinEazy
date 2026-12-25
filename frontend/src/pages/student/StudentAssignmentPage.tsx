import { ArrowRight, Crown, ExternalLink, Hourglass } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import { useCurrentUser } from '@/auth/context'
import { CourseCode } from '@/components/CourseIdentity'
import { PageHeader } from '@/components/layout/AppShell'
import { BackLink, LoadError } from '@/components/PageState'
import { DrawnCheck, ProgressBar, StatusBadge, WorkType } from '@/components/status'
import { Button } from '@/components/ui/button'
import { Panel, Skeleton } from '@/components/ui/misc'
import { DueDate } from '@/features/student/DueDate'
import { useStudentAssignment } from '@/features/student/queries'
import { SignOffSteps } from '@/features/student/SignOffSteps'
import { SubmitDialog } from '@/features/student/SubmitDialog'
import { initials } from '@/lib/format'
import type { GroupMember, StudentAssignmentDetail } from '@/lib/types'

export function StudentAssignmentPage() {
  const { id = '' } = useParams()
  const { data, isPending, isError, error, refetch } = useStudentAssignment(id)

  if (isPending) {
    return (
      <>
        <Skeleton className="mb-4 h-5 w-40" />
        <Skeleton className="mb-6 h-14 w-2/3" />
        <Skeleton className="h-80" />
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
      <BackLink to={`/student/courses/${course.id}`}><CourseCode code={course.code} />{course.title}</BackLink>
      <PageHeader title={assignment.title} />
      <div className="-mt-3 mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <StatusBadge status={submission.status} isLate={submission.isLate} />
        <WorkType type={assignment.submissionType} />
        <DueDate iso={assignment.dueDate} status={submission.status} />
      </div>
      <div className="workspace-grid">
        <SubmissionPanel key={assignment.id} detail={data} />
        <section>
          <h2 className="section-heading">What to hand in</h2>
          <p className="mt-3 max-w-prose leading-relaxed whitespace-pre-line text-slate-700">{assignment.description}</p>
          <Button variant="secondary" className="mt-5" asChild>
            <a href={assignment.onedriveUrl} target="_blank" rel="noopener noreferrer"><ExternalLink />Open OneDrive folder</a>
          </Button>
        </section>
        {assignment.submissionType === 'GROUP' && data.group && (
          <aside className="xl:col-start-2 xl:row-span-2 xl:row-start-1"><GroupStatus detail={data} /></aside>
        )}
      </div>
    </>
  )
}

function SubmissionPanel({ detail: { assignment, group } }: { detail: StudentAssignmentDetail }) {
  const [open, setOpen] = useState(false)
  const { submission, submissionType } = assignment
  const isGroup = submissionType === 'GROUP'
  const leader = group?.members.find((m) => m.memberRole === 'LEADER')
  const done = submission.status === 'SUBMITTED'
  // The group confirmed this before the student became a member.
  const joinedAfter = submission.status === 'NOT_ASSIGNED'
  const percent = [submission.acknowledgedAt, submission.confirmedAt].filter(Boolean).length * 50

  // A member watching the page is told when their leader finishes.
  const wasDone = useRef(done)
  useEffect(() => {
    if (done && !wasDone.current && !submission.canSubmit) {
      toast.success(`${submission.confirmedBy?.fullName ?? 'Your leader'} submitted ${assignment.title} for your group.`)
    }
    wasDone.current = done
  }, [done, submission, assignment.title])

  return (
    <Panel>
      <div className="flex items-start gap-3 border-b border-line p-5 sm:p-7" aria-live="polite">
        {done && <DrawnCheck />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold sm:text-2xl">
              {joinedAfter ? 'Submitted before you joined' : done ? (isGroup ? 'Your group has submitted' : 'You’ve submitted') : 'Submission'}
            </h2>
            {submission.status !== 'NO_GROUP' && !joinedAfter && (
              <div className="flex items-center gap-2">
                <ProgressBar percent={percent} label="Submission progress" className="h-1.5 w-20 bg-slate-200" />
                <span className="text-[13px] tabular-nums">{percent}%</span>
              </div>
            )}
          </div>
          <p className="mt-1.5 leading-relaxed text-slate-700">{prompt()}</p>
        </div>
      </div>
      {submission.status === 'NO_GROUP' ? (
        <Button className="m-5" asChild>
          <Link to={`/student/courses/${assignment.courseId}?tab=group`}>Set up your group</Link>
        </Button>
      ) : !joinedAfter && (
        <SignOffSteps
          submission={submission}
          action={submission.canSubmit && (
            <Button className="mt-3" onClick={() => setOpen(true)}>
              {submission.acknowledgedByMe ? 'Confirm submission' : 'Acknowledge upload'} <ArrowRight />
            </Button>
          )}
        />
      )}
      {submission.notes && <p className="mx-5 mb-6 border-t border-line pt-4 text-slate-700 sm:mx-7">{submission.notes}</p>}
      {submission.status !== 'NO_GROUP' && !joinedAfter && !done && !submission.canSubmit && (
        <p className="flex items-center gap-3 border-t border-line px-5 py-4 text-slate-700 sm:px-7">
          <Hourglass className="size-4 shrink-0 text-indigo-600" aria-hidden />
          Only {leader?.fullName ?? 'your group leader'} can sign off. This page updates when they do.
        </p>
      )}
      {submission.canSubmit && !joinedAfter && (
        <SubmitDialog assignment={assignment} groupName={isGroup ? (group?.name ?? null) : null} open={open} onOpenChange={setOpen} />
      )}
    </Panel>
  )

  function prompt() {
    if (submission.status === 'NO_GROUP') return 'This is group work. Create or join a group before you can submit.'
    if (joinedAfter) return `${submission.confirmedBy?.fullName ?? 'The leader'} confirmed it before you were in the group, so it doesn’t count for or against you.`
    if (done) return submission.isLate ? 'It was confirmed after the deadline, so it’s marked late.' : 'Your professor can see the confirmed submission.'
    if (submission.acknowledgedAt && submission.canSubmit && !submission.acknowledgedByMe) return 'As the new leader, acknowledge the upload again before confirming.'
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
  const { status, confirmedAt } = assignment.submission
  const statusFor = (member: GroupMember) =>
    confirmedAt ? (Date.parse(member.joinedAt) > Date.parse(confirmedAt) ? 'NOT_ASSIGNED' : 'SUBMITTED') : status
  return (
    <section>
      <h2 className="section-heading">{group.name}</h2>
      <p className="mt-1 text-[13px] text-muted">The leader’s sign-off counts for every member.</p>
      <ul className="mt-3 divide-y divide-line">
        {group.members.map((m) => (
          <li key={m.userId} className="flex items-center gap-3 py-3 last:pb-0">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">{initials(m.fullName)}</span>
            <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
              <p className="flex items-center gap-1.5 font-medium">
                {m.fullName}
                {m.userId === user.id && <span className="font-normal text-muted">(you)</span>}
                {m.memberRole === 'LEADER' && <Crown className="size-4 text-slate-600" aria-label="Leader" />}
              </p>
              <StatusBadge status={statusFor(m)} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
