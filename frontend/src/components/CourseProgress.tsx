import { CircleCheck } from 'lucide-react'
import { Mono } from './ui/misc'

export function CourseProgress({ submitted, total, percent }: { submitted: number; total: number; percent: number }) {
  if (!total) return <p className="text-[13px] text-muted">Nothing to submit yet</p>
  return (
    <div>
      <p className="mb-2.5 flex items-center gap-1.5 text-[13px] text-muted">
        <CircleCheck className="size-4 text-emerald-700" aria-hidden />
        <Mono className="font-semibold text-ink">{submitted}/{total}</Mono> submitted
        <span className="ml-auto tabular-nums">{percent}%</span>
      </p>
      <div className="h-1.5 overflow-hidden rounded-xs bg-slate-200" role="img" aria-label={`${submitted} of ${total} submitted`}>
        <div className="h-full origin-left animate-fill bg-submitted" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}
