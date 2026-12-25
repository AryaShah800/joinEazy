import { ArrowRight, Crown, Hourglass } from 'lucide-react'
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
import { OneDriveLink, SignOffSteps } from '@/features/student/SignOffSteps'
import { SubmitDialog } from '@/features/student/SubmitDialog'
import { initials } from '@/lib/format'
import type { GroupMember, StudentAssignmentDetail, SubmissionStatus } from '@/lib/types'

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
        <div className="space-y-8">
          <section>
            <h2 className="section-heading">What to hand in</h2>
            <p className="mt-3 max-w-prose leading-relaxed whitespace-pre-line text-slate-700">{assignment.description}</p>
            {/* Otherwise the link is part of step 1. */}
            {!hasSteps(submission.status) && <div className="mt-5"><OneDriveLink url={assignment.onedriveUrl} /></div>}
          </section>
          <SubmissionPanel key={assignment.id} detail={data} />
        </div>
        {assignment.submissionType === 'GROUP' && data.group && (
          <aside><GroupStatus detail={data} /></aside>
        )}
      </div>
    </>
  )
}

const hasSteps = (status: SubmissionStatus) => status !== 'NO_GROUP' && status !== 'NOT_ASSIGNED'

function SubmissionPanel({ detail: { assignment, group } }: { detail: StudentAssignmentDetail }) {
  const [open, setOpen] = useState(false)
  const { submission, submissionType } = assignment
  const isGroup = submissionType === 'GROUP'
  const leader = group?.members.find((m) => m.memberRole === 'LEADER')
  const done = submission.status === 'SUBMITTED'
  // The group confirmed this before the student became a member.
  const joinedAfter = submission.status === 'NOT_ASSIGNED'
  const percent = [submission.acknowledgedAt, submission.confirmedAt].filter(Boolean).length * 50

  const note =
    submission.status === 'NO_GROUP' ? 'You’re not in a group yet.'
    : joinedAfter ? 'It doesn’t count towards your progress.'
    : !done && submission.acknowledgedAt && submission.canSubmit && !submission.acknowledgedByMe ? 'You’re the new leader. Acknowledge the upload again.'
    : null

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
            {hasSteps(submission.status) && (
              <div className="flex items-center gap-2">
                <ProgressBar percent={percent} label="Submission progress" className="h-1.5 w-20 bg-slate-200" />
                <span className="text-[13px] tabular-nums">{percent}%</span>
              </div>
            )}
          </div>
          {note && <p className="mt-1.5 leading-relaxed text-slate-700">{note}</p>}
        </div>
      </div>
      {submission.status === 'NO_GROUP' ? (
        <Button className="m-5" asChild>
          <Link to={`/student/courses/${assignment.courseId}?tab=group`}>Set up your group</Link>
        </Button>
      ) : !joinedAfter && (
        <SignOffSteps
          assignment={assignment}
          action={submission.canSubmit && (
            <Button onClick={() => setOpen(true)}>
              {submission.acknowledgedByMe ? 'Confirm submission' : 'Acknowledge upload'} <ArrowRight />
            </Button>
          )}
        />
      )}
      {submission.notes && <p className="mx-5 mb-6 border-t border-line pt-4 text-slate-700 sm:mx-7">{submission.notes}</p>}
      {isGroup && hasSteps(submission.status) && !done && (
        <p className="flex items-start gap-3 border-t border-line px-5 py-4 text-slate-700 sm:px-7">
          {submission.canSubmit
            ? <Crown className="mt-1 size-4 shrink-0 text-indigo-600" aria-hidden />
            : <Hourglass className="mt-1 size-4 shrink-0 text-indigo-600" aria-hidden />}
          Only {submission.canSubmit || !leader ? 'the group leader' : `${leader.fullName}, the group leader,`} can do this. It updates everyone in the group.
        </p>
      )}
      {submission.canSubmit && !joinedAfter && (
        <SubmitDialog assignment={assignment} groupName={isGroup ? (group?.name ?? null) : null} open={open} onOpenChange={setOpen} />
      )}
    </Panel>
  )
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
