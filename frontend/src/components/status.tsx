import { UserRound, UsersRound } from 'lucide-react'
import { STATUS_META } from '@/lib/status'
import type { SubmissionStatus, SubmissionType } from '@/lib/types'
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

// One segment per piece of work, coloured by status, so the bar shows what is left as well as what is done.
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
      {segments.map((segment, i) => (
        <span
          key={segment.key}
          title={`${segment.label}: ${STATUS_META[segment.status].label}`}
          className={cn('h-full flex-1 rounded-[3px]', STATUS_META[segment.status].segment, 'origin-left animate-fill transition-colors duration-500')}
          style={{ animationDelay: `${Math.min(i * 45, 360)}ms` }}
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

export function TypeBadge({ type, className }: { type: SubmissionType; className?: string }) {
  const Icon = type === 'GROUP' ? UsersRound : UserRound
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium whitespace-nowrap text-slate-700', className)}>
      <Icon className="size-3.5" aria-hidden />
      {type === 'GROUP' ? 'Group' : 'Individual'}
    </span>
  )
}

/** A checkmark that draws itself when it first appears. */
export function DrawnCheck({ className }: { className?: string }) {
  return (
    <span className={cn('grid size-12 shrink-0 animate-pop place-items-center rounded-full bg-submitted text-white', className)} aria-hidden>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className="size-3/5">
        <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} strokeDasharray={1} className="animate-draw" />
      </svg>
    </span>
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
      className={cn('h-2 overflow-hidden rounded-full bg-slate-100', className)}
    >
      <div
        className={cn('h-full origin-left rounded-full transition-[scale,background-color] duration-700 ease-out-soft', percent === 100 ? 'bg-submitted' : 'bg-progress')}
        style={{ scale: `${percent / 100} 1` }}
      />
    </div>
  )
}
