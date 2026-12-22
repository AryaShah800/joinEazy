import { ArrowLeft, ExternalLink, Pencil, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { PageHeader } from '@/components/layout/AppShell'
import { SegmentedProgress, StatusBadge, StatusLegend } from '@/components/status'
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
  const orderedGroups = [...groups].sort((a, b) => {
    const priority = ['OVERDUE', 'ACKNOWLEDGED', 'PENDING', 'SUBMITTED']
    return priority.indexOf(a.status) - priority.indexOf(b.status)
  })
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

      <div className="workspace-grid">
        <Panel>
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="section-heading"><UsersRound />Group status</h2>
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
              {orderedGroups.map((g) => (
                <li key={g.groupId} className="flex flex-col gap-2 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="mb-1 text-base font-semibold">{g.name}</p>
                    {g.acknowledgedAt && g.acknowledgedBy && (
                      <p className="text-[13px] text-muted">{g.acknowledgedBy.fullName} confirmed the upload <Mono className="block text-xs">{formatDateTime(g.acknowledgedAt)}</Mono></p>
                    )}
                    <p className="mt-1 text-[13px] text-muted">
                      {g.status === 'SUBMITTED' && g.confirmedBy && g.confirmedAt ? (
                        <>
                          {g.confirmedBy.fullName} confirmed submission <Mono className="block text-xs">{formatDateTime(g.confirmedAt)}</Mono>
                        </>
                      ) : g.status === 'ACKNOWLEDGED' && g.acknowledgedBy ? (
                        'Final step pending'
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

        <aside className="space-y-5">
          <Panel className="space-y-4 p-5">
            <h2 className="section-heading">Group progress</h2>
            <p className="text-3xl font-bold tracking-tight">{groups.length ? Math.round(100 * submitted / groups.length) + '%' : '—'}</p>
            <SegmentedProgress unit="groups" segments={orderedGroups.map((g) => ({ key: g.groupId, label: g.name, status: g.status }))} />
            <StatusLegend statuses={[...new Set(orderedGroups.map((g) => g.status))]} />
          </Panel>
          <Panel className="p-5">
            <h2 className="section-heading mb-4">Assignment brief</h2>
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
        </aside>
      </div>

      <AssignmentFormDialog open={editing} onOpenChange={setEditing} assignment={assignment} />
    </>
  )
}
