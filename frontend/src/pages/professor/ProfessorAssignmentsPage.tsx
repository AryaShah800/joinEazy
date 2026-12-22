import { ClipboardList, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { PageHeader } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { EmptyState, Mono, Panel, Skeleton } from '@/components/ui/misc'
import { AssignmentFormDialog } from '@/features/professor/AssignmentFormDialog'
import { TargetLabel } from '@/features/professor/TargetLabel'
import { DateTile } from '@/components/Activity'
import { SegmentedProgress, StatusLegend } from '@/components/status'
import { useAdminOverview, useAdminAssignments, useDeleteAssignment } from '@/features/professor/queries'
import { ApiError } from '@/lib/api'
import { formatDateTime, formatRelative } from '@/lib/format'
import type { AdminAssignment } from '@/lib/types'

export function ProfessorAssignmentsPage() {
  const { data, isPending, isError, refetch } = useAdminAssignments()
  const { data: overview } = useAdminOverview()
  const [editing, setEditing] = useState<AdminAssignment | 'new' | null>(null)
  const [deleting, setDeleting] = useState<AdminAssignment | null>(null)
  const remove = useDeleteAssignment()

  function confirmDelete() {
    if (!deleting) return
    remove.mutate(deleting.id, {
      onSuccess: () => {
        toast.success(`Deleted ${deleting.title}`)
        setDeleting(null)
      },
      onError: (err) => {
        toast.error(err instanceof ApiError ? err.message : 'Couldn’t delete the assignment. Try again.')
        setDeleting(null)
      },
    })
  }

  return (
    <>
      <PageHeader
        title="Assignments"
        description="Open an assignment to review group confirmations and notes."
        actions={
          <Button onClick={() => setEditing('new')}>
            <Plus />
            New assignment
          </Button>
        }
      />

      {isPending ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <Panel>
          <EmptyState icon={<ClipboardList />} title="Assignments didn’t load" action={<Button onClick={() => refetch()}>Try again</Button>} />
        </Panel>
      ) : data.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<ClipboardList />}
            title="No assignments yet"
            action={
              <Button onClick={() => setEditing('new')}>
                <Plus />
                Create the first assignment
              </Button>
            }
          >
            Add a title, a OneDrive folder link and a due date. Target every student or just some groups.
          </EmptyState>
        </Panel>
      ) : (
        <ul className="grid items-start gap-4 xl:grid-cols-2">
            {data.map((a) => {
              const index = overview?.assignments.findIndex((row) => row.id === a.id)
              const segments = overview?.groupMatrix.flatMap((group) => {
                const cell = index === undefined ? undefined : group.statuses[index]
                return cell && cell.status !== 'NOT_ASSIGNED'
                  ? [{ key: group.groupId, label: group.name, status: cell.status }]
                  : []
              }) ?? []
              return (
                <li key={a.id} className="rounded-2xl border border-line bg-white p-4 shadow-xs sm:p-5">
                  <div className="flex items-start gap-3 sm:gap-4">
                    <DateTile iso={a.dueDate} />
                    <div className="min-w-0 flex-1">
                      <Link to={`/professor/assignments/${a.id}`} className="text-base font-semibold tracking-tight hover:text-indigo-700 sm:text-lg">
                        {a.title}
                      </Link>
                      <p className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted">
                        <Mono className="text-xs">{formatDateTime(a.dueDate)}</Mono>
                        <span>Due {formatRelative(a.dueDate)}</span>
                        <TargetLabel assignment={a} />
                      </p>
                    </div>
                    <div className="flex">
                      <Button variant="ghost" size="icon" aria-label={`Edit ${a.title}`} onClick={() => setEditing(a)}>
                        <Pencil />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={`Delete ${a.title}`} onClick={() => setDeleting(a)}>
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center gap-4">
                    <div className="flex-1"><SegmentedProgress segments={segments} unit="groups" /></div>
                    <p className="text-xs text-muted"><Mono className="font-medium text-ink">{a.submittedGroups}/{a.targetedGroups}</Mono> submitted</p>
                  </div>
                  {segments.length > 0 && <div className="mt-3"><StatusLegend statuses={[...new Set(segments.map((s) => s.status))]} /></div>}
                </li>
              )
            })}
        </ul>
      )}

      <AssignmentFormDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        assignment={editing && editing !== 'new' ? editing : undefined}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.title ?? 'assignment'}?`}
        description={
          deleting?.submittedGroups
            ? `${deleting.submittedGroups} ${deleting.submittedGroups === 1 ? 'group has' : 'groups have'} already confirmed a submission. Their confirmation records are deleted too. Files in OneDrive aren’t touched.`
            : 'Students will no longer see it. Files in OneDrive aren’t touched.'
        }
        confirmLabel="Delete assignment"
        destructive
        pending={remove.isPending}
        onConfirm={confirmDelete}
      />
    </>
  )
}
