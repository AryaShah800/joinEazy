import { ArrowLeft, ExternalLink, Pencil, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { PageHeader } from '@/components/layout/AppShell'
import { StatusBadge } from '@/components/status'
import { Button } from '@/components/ui/button'
import { EmptyState, Mono, Panel, Skeleton } from '@/components/ui/misc'
import { AssignmentFormDialog } from '@/features/professor/AssignmentFormDialog'
import { useAssignmentDetail } from '@/features/professor/queries'
import { ApiError } from '@/lib/api'
import { formatDateTime, formatRelative } from '@/lib/format'
import { TargetLabel } from '@/features/professor/TargetLabel'

export function AssignmentDetailPage() {
  const { id = '' } = useParams()
  const { data, isPending, isError, error, refetch } = useAssignmentDetail(id)
  const [editing, setEditing] = useState(false)

  const back = (
    <Link to="/professor/assignments" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
      <ArrowLeft className="size-4" aria-hidden />
      All assignments
    </Link>
  )

  if (isPending) {
    return (
      <>
        {back}
        <Skeleton className="mb-6 h-14 w-2/3" />
        <Skeleton className="h-64 rounded-xl" />
      </>
    )
  }
  if (isError) {
    const missing = error instanceof ApiError && (error.status === 404 || error.status === 400)
    return (
      <>
        {back}
        <Panel>
          <EmptyState
            icon={<UsersRound />}
            title={missing ? 'This assignment doesn’t exist' : 'The assignment didn’t load'}
            action={
              missing ? (
                <Button asChild>
                  <Link to="/professor/assignments">Back to assignments</Link>
                </Button>
              ) : (
                <Button onClick={() => refetch()}>Try again</Button>
              )
            }
          >
            {missing ? 'It may have been deleted.' : undefined}
          </EmptyState>
        </Panel>
      </>
    )
  }

  const { assignment, groups } = data
  const submitted = groups.filter((g) => g.status === 'SUBMITTED').length

  return (
    <>
      {back}
      <PageHeader
        title={assignment.title}
        actions={
          <>
            <Button variant="secondary" asChild>
              <a href={assignment.onedriveUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink />
                OneDrive
              </a>
            </Button>
            <Button variant="secondary" onClick={() => setEditing(true)}>
              <Pencil />
              Edit
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <Panel>
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="text-sm font-semibold">Group status</h2>
            <Mono className="text-sm text-slate-600">
              {submitted}/{groups.length} submitted
            </Mono>
          </div>
          {groups.length === 0 ? (
            <EmptyState icon={<UsersRound />} title="No groups targeted">
              {assignment.targetType === 'ALL'
                ? 'No student has formed a group yet. Groups get this assignment as soon as they’re created.'
                : 'Edit the assignment to choose which groups it’s for.'}
            </EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {groups.map((g) => (
                <li key={g.groupId} className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">{g.name}</p>
                    <p className="text-sm text-muted">
                      {g.status === 'SUBMITTED' && g.confirmedBy && g.confirmedAt ? (
                        <>
                          {g.confirmedBy.fullName} confirmed <Mono>{formatDateTime(g.confirmedAt)}</Mono>
                        </>
                      ) : g.status === 'ACKNOWLEDGED' && g.acknowledgedBy ? (
                        `${g.acknowledgedBy.fullName} confirmed the upload; final step pending`
                      ) : (
                        `${g.memberCount} ${g.memberCount === 1 ? 'member' : 'members'}, nothing confirmed yet`
                      )}
                    </p>
                    {g.notes && <p className="mt-1 text-sm text-slate-600">“{g.notes}”</p>}
                  </div>
                  <StatusBadge status={g.status} isLate={g.isLate} className="shrink-0 self-start sm:self-center" />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="h-fit p-5">
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-muted">Due</dt>
              <dd className="mt-0.5">
                <Mono>{formatDateTime(assignment.dueDate)}</Mono>
                <span className="ml-2 text-xs text-muted">{formatRelative(assignment.dueDate)}</span>
              </dd>
            </div>
            <div>
              <dt className="text-muted">Assigned to</dt>
              <dd className="mt-0.5">
                <TargetLabel assignment={assignment} />
              </dd>
            </div>
            <div>
              <dt className="text-muted">Description</dt>
              <dd className="mt-0.5 whitespace-pre-line text-slate-700">{assignment.description}</dd>
            </div>
          </dl>
        </Panel>
      </div>

      <AssignmentFormDialog open={editing} onOpenChange={setEditing} assignment={assignment} />
    </>
  )
}
