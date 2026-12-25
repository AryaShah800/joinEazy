import { Clock3, UserRound, UsersRound } from 'lucide-react'
import { STATUS_META } from '@/lib/status'
import type { SubmissionStatus, SubmissionType } from '@/lib/types'
import { cn } from '@/lib/utils'

export function StatusBadge({ status, isLate, count, className }: { status: SubmissionStatus; isLate?: boolean; count?: number; className?: string }) {
  const meta = STATUS_META[status]
  const Icon = meta.icon
  return (
    <span className={cn('inline-flex flex-wrap items-center gap-1.5', className)}>
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-sm px-2 py-1 text-xs font-medium',
          meta.badge,
        )}
      >
        <Icon className="size-3.5 shrink-0" aria-hidden />
        {count !== undefined && <span className="font-semibold tabular-nums">{count}</span>}
        {meta.label}
      </span>
      {isLate && (
        <span className="inline-flex items-center gap-1 rounded-sm bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800"><Clock3 size={13} aria-hidden />Late</span>
      )}
    </span>
  )
}

export interface Segment {
  key: string
  status: SubmissionStatus
  label: string
}

// One segment per piece of work, coloured by status, so the bar shows what is left as well as what is done.
export function SegmentedProgress({ segments, className, unit = 'assignments' }: { segments: Segment[]; className?: string; unit?: string }) {
  if (segments.length === 0) {
    return <div className={cn('h-2.5 bg-slate-200', className)} aria-hidden />
  }
  const submitted = segments.filter((s) => s.status === 'SUBMITTED').length
  return (
    <div
      className={cn('flex h-2.5 overflow-hidden', className)}
      role="img"
      style={{ gap: `min(4px, ${15 / segments.length}%)` }}
      aria-label={`${submitted} of ${segments.length} ${unit} submitted`}
    >
      {segments.map((segment, i) => (
        <span
          key={segment.key}
          title={`${segment.label}: ${STATUS_META[segment.status].label}`}
          className={cn('h-full flex-1 rounded-xs', STATUS_META[segment.status].segment, 'origin-left animate-fill transition-colors')}
          style={{ animationDelay: `${Math.min(i * 25, 100)}ms` }}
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

export function WorkType({ type }: { type: SubmissionType }) {
  const Icon = type === 'GROUP' ? UsersRound : UserRound
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap">
      <Icon className="size-3.5" aria-hidden />
      {type === 'GROUP' ? 'Group' : 'Individual'}
    </span>
  )
}

/** A checkmark that draws itself when it first appears. */
export function DrawnCheck() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="size-9 shrink-0 text-emerald-700" aria-hidden>
      <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} strokeDasharray={1} className="animate-draw" />
    </svg>
  )
}

export function ProgressBar({ percent, label, className }: { percent: number; label: string; className?: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('h-2 overflow-hidden rounded-xs bg-slate-200', className)}
    >
      <div
        className={cn('h-full origin-left transition-[scale,background-color] duration-200 ease-out-soft', percent === 100 ? 'bg-submitted' : 'bg-progress')}
        style={{ scale: `${percent / 100} 1` }}
      />
    </div>
  )
}
