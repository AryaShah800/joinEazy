import { CheckCheck, History, Upload } from 'lucide-react'
import { formatDateTime } from '@/lib/format'
import { Mono, Panel } from './ui/misc'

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
    <Panel className="p-5">
      <h2 className="section-heading"><History />{title}</h2>
      {!recent.length && <p className="mt-3 text-muted">Confirmation activity will appear here after the first upload is acknowledged.</p>}
      <ol className="mt-4 space-y-4">
        {recent.map((event) => (
          <li key={event.id} className="relative flex gap-3 before:absolute before:inset-y-0 before:left-[15px] before:h-[calc(100%+1rem)] before:w-px before:bg-line last:before:hidden">
            <span className="relative grid size-8 shrink-0 place-items-center rounded-full bg-page ring-4 ring-white">
              {event.upload ? <Upload size={16} className="text-indigo-500" /> : <CheckCheck size={18} className="text-submitted" />}
            </span>
            <div className="text-[13px] leading-5 text-muted">
              <p><strong className="font-semibold text-ink">{event.person}</strong> {event.upload ? 'acknowledged the upload' : 'confirmed submission'}{event.group && <> for {event.group}</>}</p>
              <p className="font-medium text-ink">{event.assignment}</p>
              <Mono className="text-xs">{formatDateTime(event.time)}</Mono>
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  )
}

export function DateTile({ iso }: { iso: string }) {
  const date = new Date(iso)
  return (
    <time dateTime={iso} className="grid w-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-white font-mono">
      <span className="w-full bg-indigo-50 py-0.5 text-center text-[11px] font-semibold text-indigo-700 uppercase">
        {date.toLocaleString(undefined, { month: 'short' })}
      </span>
      <span className="py-0.5 text-base font-semibold">{date.getDate()}</span>
    </time>
  )
}
