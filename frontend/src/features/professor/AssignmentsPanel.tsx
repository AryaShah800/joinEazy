import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { DateTile } from '@/components/Activity'
import { SegmentedProgress, StatusLegend, TypeBadge } from '@/components/status'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Mono } from '@/components/ui/misc'
import { AssignmentFormDialog } from '@/features/professor/AssignmentFormDialog'
import { useDeleteAssignment } from '@/features/professor/queries'
import { TargetLabel } from '@/features/professor/TargetLabel'
import { ApiError } from '@/lib/api'
import { formatDateTime, formatRelative } from '@/lib/format'
import type { CourseAssignment, CourseOverview } from '@/lib/types'

export function AssignmentsPanel({ overview }: { overview: CourseOverview }) {
  const [editing, setEditing] = useState<CourseAssignment | null>(null)
  const [deleting, setDeleting] = useState<CourseAssignment | null>(null)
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
      <ul className="grid items-start gap-4 xl:grid-cols-2">
            {overview.assignments.map((a) => {
              const segments = overview.submissions
                .filter((row) => row.assignmentId === a.id)
                .map((row) => ({ key: row.ownerId, label: row.ownerName, status: row.status }))
              return (
                <li key={a.id} className="surface p-4 sm:p-5">
                  <div className="flex items-start gap-3 sm:gap-4">
                    <DateTile iso={a.dueDate} />
                    <div className="min-w-0 flex-1">
                      <Link to={`/professor/assignments/${a.id}`} className="-my-1.5 inline-flex min-h-10 items-center py-1.5 text-base font-semibold tracking-tight hover:text-indigo-700 sm:text-lg">
                        {a.title}
                      </Link>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                        <TypeBadge type={a.submissionType} />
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
                    <div className="flex-1"><SegmentedProgress segments={segments} unit={a.submissionType === 'GROUP' ? 'groups' : 'students'} /></div>
                    <p className="text-xs text-muted"><Mono className="font-medium text-ink">{a.submitted}/{a.targeted}</Mono> submitted</p>
                  </div>
                  {segments.length > 0 && <div className="mt-3"><StatusLegend statuses={[...new Set(segments.map((s) => s.status))]} /></div>}
                </li>
              )
            })}
      </ul>

      <AssignmentFormDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        courseId={overview.course.id}
        assignment={editing ?? undefined}
        typeLocked={overview.submissions.some((row) => row.assignmentId === editing?.id && row.acknowledgedAt)}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.title ?? 'assignment'}?`}
        description={
          deleting?.submitted
            ? `${deleting.submitted} ${deleting.submitted === 1 ? 'submission is' : 'submissions are'} already confirmed. Those records are deleted too. Files in OneDrive aren’t touched.`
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
