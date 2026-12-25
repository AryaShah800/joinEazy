import { Crown, ExternalLink, Pencil, UserRound, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { CourseMark } from '@/components/CourseIdentity'
import { PageHeader } from '@/components/layout/AppShell'
import { BackLink, LoadError } from '@/components/PageState'
import { SegmentedProgress, StatusBadge, StatusLegend, TypeBadge, type Segment } from '@/components/status'
import { Button } from '@/components/ui/button'
import { EmptyState, Mono, Panel, Skeleton } from '@/components/ui/misc'
import { AssignmentFormDialog } from '@/features/professor/AssignmentFormDialog'
import { useAssignmentDetail } from '@/features/professor/queries'
import { TargetLabel } from '@/features/professor/TargetLabel'
import { formatDateTime, formatRelative } from '@/lib/format'
import { STATUS_META } from '@/lib/status'
import type { AssignmentDetail, OwedStatus, SubmissionRow } from '@/lib/types'
import { cn } from '@/lib/utils'

const STATUSES: OwedStatus[] = ['OVERDUE', 'ACKNOWLEDGED', 'PENDING', 'SUBMITTED']

export function ProfessorAssignmentPage() {
  const { id = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const status = STATUSES.find((s) => s === params.get('status')) ?? null
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useAssignmentDetail(id, status)
  const [editing, setEditing] = useState(false)

  if (isPending) {
    return (
      <>
        <Skeleton className="mb-4 h-5 w-40" />
        <Skeleton className="mb-6 h-14 w-2/3" />
        <Skeleton className="h-64 rounded-2xl" />
      </>
    )
  }
  if (isError) {
    return <><BackLink to="/professor">Courses</BackLink><LoadError error={error} what="assignment" home="/professor" onRetry={refetch} /></>
  }

  const { course, assignment, counts } = data
  const isGroup = assignment.submissionType === 'GROUP'
  const total = STATUSES.reduce((n, s) => n + counts[s], 0)
  const rows = [...data.submissions].sort((a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status))
  const setStatus = (next: OwedStatus | null) => setParams(next ? { status: next } : {}, { replace: true })

  return (
    <>
      <BackLink to={`/professor/courses/${course.id}?tab=assignments`}><CourseMark code={course.code} className="size-7 rounded-lg" />{course.title}</BackLink>
      <PageHeader
        title={assignment.title}
        actions={
          <>
            <Button variant="secondary" asChild>
              <a href={assignment.onedriveUrl} target="_blank" rel="noopener noreferrer"><ExternalLink />OneDrive</a>
            </Button>
            <Button variant="secondary" onClick={() => setEditing(true)}><Pencil />Edit</Button>
          </>
        }
      />
      <div className="workspace-grid">
        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
            <h2 className="section-heading">{isGroup ? <UsersRound /> : <UserRound />}{isGroup ? 'Group' : 'Student'} submissions</h2>
            <Mono className="text-sm text-slate-600">{counts.SUBMITTED}/{total} submitted</Mono>
          </div>
          <div className="flex flex-wrap gap-2 border-b border-line px-5 py-4" role="group" aria-label="Filter by status">
            <FilterChip label="All" count={total} active={!status} onClick={() => setStatus(null)} />
            {STATUSES.map((s) => (
              <FilterChip key={s} status={s} label={STATUS_META[s].label} count={counts[s]} active={status === s} onClick={() => setStatus(s)} />
            ))}
          </div>
          {rows.length === 0 ? (
            <NoRows detail={data} filtered={total > 0} onClear={() => setStatus(null)} />
          ) : (
            <ul className={cn('divide-y divide-line transition-opacity', isPlaceholderData && 'opacity-60')}>
              {rows.map((row) => <SubmissionItem key={row.ownerId} row={row} />)}
            </ul>
          )}
        </Panel>

        <aside className="space-y-5">
          <Panel className="space-y-4 p-5">
            <h2 className="section-heading">Progress</h2>
            <p className="text-3xl font-bold tracking-tight">{total ? `${Math.round((100 * counts.SUBMITTED) / total)}%` : '—'}</p>
            <SegmentedProgress
              unit={isGroup ? 'groups' : 'students'}
              segments={STATUSES.toReversed().flatMap((s) =>
                Array.from({ length: counts[s] }, (_, i): Segment => ({ key: `${s}${i}`, label: isGroup ? 'Group' : 'Student', status: s })),
              )}
            />
            <StatusLegend statuses={STATUSES.filter((s) => counts[s] > 0)} />
          </Panel>
          <Panel className="p-5">
            <h2 className="section-heading mb-4">Assignment brief</h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-muted">Submission type</dt>
                <dd className="mt-1"><TypeBadge type={assignment.submissionType} /></dd>
              </div>
              <div>
                <dt className="text-muted">Due</dt>
                <dd className="mt-0.5">
                  <Mono>{formatDateTime(assignment.dueDate)}</Mono>
                  <span className="ml-2 text-xs text-muted">{formatRelative(assignment.dueDate)}</span>
                </dd>
              </div>
              <div>
                <dt className="text-muted">Assigned to</dt>
                <dd className="mt-0.5"><TargetLabel assignment={assignment} /></dd>
              </div>
              <div>
                <dt className="text-muted">Description</dt>
                <dd className="mt-0.5 whitespace-pre-line text-slate-700">{assignment.description}</dd>
              </div>
            </dl>
          </Panel>
        </aside>
      </div>
      <AssignmentFormDialog courseId={course.id} open={editing} onOpenChange={setEditing} assignment={assignment} typeLocked={counts.SUBMITTED + counts.ACKNOWLEDGED > 0} />
    </>
  )
}

function FilterChip({ status, label, count, active, onClick }: { status?: OwedStatus; label: string; count: number; active: boolean; onClick: () => void }) {
  const Icon = status && STATUS_META[status].icon
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-2 text-xs font-medium transition-colors',
        active ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50',
      )}
    >
      {Icon && <Icon size={14} aria-hidden />}
      {label} <span className={cn('font-mono text-xs', active ? 'text-indigo-100' : 'text-muted')}>{count}</span>
    </button>
  )
}

function SubmissionItem({ row }: { row: SubmissionRow }) {
  return (
    <li className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-base font-semibold">
          {row.ownerName} {row.studentCode && <Mono className="ml-1 text-xs font-normal text-muted">{row.studentCode}</Mono>}
        </p>
        {row.members && (
          <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-muted">
            {row.members.map((m) => (
              <li key={m.id} className="inline-flex items-center gap-1">
                {m.memberRole === 'LEADER' && <Crown className="size-3.5 text-muted" aria-label="Leader" />}
                {m.fullName}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-1.5 text-[13px] text-slate-700">
          {row.confirmedAt && row.confirmedBy ? (
            <>Submitted by {row.confirmedBy.fullName} <Mono className="text-xs text-muted">{formatDateTime(row.confirmedAt)}</Mono></>
          ) : row.acknowledgedAt && row.acknowledgedBy ? (
            <>Upload acknowledged by {row.acknowledgedBy.fullName} <Mono className="text-xs text-muted">{formatDateTime(row.acknowledgedAt)}</Mono></>
          ) : (
            <span className="text-muted">Nothing acknowledged yet</span>
          )}
        </p>
        {row.notes && <p className="mt-1.5 border-l-2 border-line pl-3 text-slate-600">{row.notes}</p>}
      </div>
      <StatusBadge status={row.status} isLate={row.isLate} className="shrink-0 self-start sm:self-center" />
    </li>
  )
}

function NoRows({ detail: { assignment }, filtered, onClear }: { detail: AssignmentDetail; filtered: boolean; onClear: () => void }) {
  if (filtered) {
    return <EmptyState icon={<UsersRound />} title="Nothing with this status" action={<Button variant="secondary" onClick={onClear}>Show all</Button>} />
  }
  return (
    <EmptyState icon={<UsersRound />} title={assignment.submissionType === 'GROUP' ? 'No groups yet' : 'No students yet'}>
      {assignment.submissionType === 'INDIVIDUAL'
        ? 'Students get this assignment as soon as they enrol.'
        : assignment.targetType === 'ALL'
          ? 'Groups get this assignment as soon as students form them.'
          : 'Edit the assignment to choose which groups it’s for.'}
    </EmptyState>
  )
}
