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
import { useAdminAssignments, useDeleteAssignment } from '@/features/professor/queries'
import { ApiError } from '@/lib/api'
import { formatDateTime, formatRelative } from '@/lib/format'
import type { AdminAssignment } from '@/lib/types'

export function ProfessorAssignmentsPage() {
  const { data, isPending, isError, refetch } = useAdminAssignments()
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
        description="Create work, choose who it’s for, and see who has confirmed."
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
        <Panel>
          <ul className="divide-y divide-line">
            {data.map((a) => {
              const rate = a.targetedGroups ? Math.round((a.submittedGroups / a.targetedGroups) * 100) : 0
              return (
                <li key={a.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <Link to={`/professor/assignments/${a.id}`} className="font-medium text-ink hover:text-indigo-600">
                      {a.title}
                    </Link>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <Mono className="text-slate-600">{formatDateTime(a.dueDate)}</Mono>
                      <span className="text-muted">due {formatRelative(a.dueDate)}</span>
                      <TargetLabel assignment={a} />
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-28">
                      <div className="flex justify-between text-xs">
                        <Mono className="text-ink">
                          {a.submittedGroups}/{a.targetedGroups}
                        </Mono>
                        <span className="text-muted">submitted</span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-submitted" style={{ width: `${rate}%` }} />
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" aria-label={`Edit ${a.title}`} onClick={() => setEditing(a)}>
                        <Pencil />
                      </Button>
                      <Button variant="ghost" size="sm" aria-label={`Delete ${a.title}`} onClick={() => setDeleting(a)}>
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </Panel>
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
