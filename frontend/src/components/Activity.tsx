import { CheckCheck, Upload } from 'lucide-react'
import { formatDateTime } from '@/lib/format'
import { Mono } from './ui/misc'

export interface ActivityEntry {
  id: string
  time: string
  person: string
  assignment: string
  group?: string
  upload?: boolean
}

export function Activity({ entries, title }: { entries: ActivityEntry[]; title: string }) {
  const recent = [...entries].sort((a, b) => Date.parse(b.time) - Date.parse(a.time)).slice(0, 6)
  return (
    <section>
      <h2 className="section-heading">{title}</h2>
      {!recent.length && <p className="mt-3 text-muted">Activity starts when someone acknowledges an upload.</p>}
      <ol className="mt-4 space-y-4">
        {recent.map((event) => (
          <li key={event.id} className="relative flex gap-3 before:absolute before:top-6 before:bottom-[-0.75rem] before:left-2 before:w-px before:bg-line last:before:hidden">
            <span className="mt-0.5 grid size-4 shrink-0 place-items-center">
              {event.upload ? <Upload size={16} className="text-muted" /> : <CheckCheck size={18} className="text-submitted" />}
            </span>
            <div className="text-[13px] leading-5 text-muted">
              <p><strong className="font-semibold text-ink">{event.person}</strong> {event.upload ? 'acknowledged the upload' : 'confirmed submission'}{event.group && <> for {event.group}</>}</p>
              <p className="font-medium text-ink">{event.assignment}</p>
              <Mono className="text-xs">{formatDateTime(event.time)}</Mono>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function DeadlineDate({ iso }: { iso: string }) {
  const date = new Date(iso)
  return (
    <time dateTime={iso} className="grid w-10 shrink-0 place-items-center tabular-nums">
      <span className="text-xs font-medium text-muted">
        {date.toLocaleString(undefined, { month: 'short' })}
      </span>
      <span className="text-xl font-semibold">{date.getDate()}</span>
    </time>
  )
}
