import { Mono } from '@/components/ui/misc'
import { useNow } from '@/hooks/useNow'
import { formatDateTime, formatRelative, isDueSoon } from '@/lib/format'
import type { SubmissionStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

export function DueDate({ iso, status }: { iso: string; status: SubmissionStatus }) {
  const now = useNow()
  const done = status === 'SUBMITTED'
  const overdue = !done && status !== 'NOT_ASSIGNED' && Date.parse(iso) < now.getTime()
  const soon = !done && isDueSoon(iso)
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-slate-600">
      <Mono>
        <time dateTime={iso}>{formatDateTime(iso)}</time>
      </Mono>
      <span className={cn('text-xs', overdue ? 'font-medium text-rose-600' : soon ? 'font-medium text-amber-800' : 'text-muted')}>
        {overdue ? `was due ${formatRelative(iso)}` : `due ${formatRelative(iso)}`}
      </span>
    </span>
  )
}
