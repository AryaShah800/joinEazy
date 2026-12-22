import { STATUS_META } from '@/lib/status'
import type { SubmissionStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

export function StatusBadge({ status, isLate, className }: { status: SubmissionStatus; isLate?: boolean; className?: string }) {
  const meta = STATUS_META[status]
  const Icon = meta.icon
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
          meta.badge,
        )}
      >
        <Icon className="size-3.5" aria-hidden />
        {meta.label}
      </span>
      {isLate && (
        <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[0.6875rem] font-medium text-amber-800">Late</span>
      )}
    </span>
  )
}

export interface Segment {
  key: string
  status: SubmissionStatus
  label: string
}

// One segment per assignment, ordered by due date: the group's whole term at a glance.
export function SegmentedProgress({ segments, className, unit = 'assignments' }: { segments: Segment[]; className?: string; unit?: string }) {
  if (segments.length === 0) {
    return <div className={cn('h-2.5 rounded-full bg-slate-100', className)} aria-hidden />
  }
  const submitted = segments.filter((s) => s.status === 'SUBMITTED').length
  return (
    <div
      className={cn('flex h-2.5 overflow-hidden', className)}
      role="img"
      style={{ gap: `min(4px, ${15 / segments.length}%)` }}
      aria-label={`${submitted} of ${segments.length} ${unit} submitted`}
    >
      {segments.map((segment) => (
        <span
          key={segment.key}
          title={`${segment.label}: ${STATUS_META[segment.status].label}`}
          className={cn('h-full flex-1 rounded-[3px]', STATUS_META[segment.status].segment)}
        />
      ))}
    </div>
  )
}

export function StatusLegend({ statuses }: { statuses: SubmissionStatus[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {statuses.map((status) => {
        const { icon: Icon, label, badge } = STATUS_META[status]
        return (
          <li key={status} className="inline-flex items-center gap-1.5">
            <Icon size={15} className={cn(badge, 'bg-transparent')} aria-hidden /> {label}
          </li>
        )
      })}
    </ul>
  )
}
