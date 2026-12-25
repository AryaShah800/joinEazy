const dateTime = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

const shortDate = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })
const shortDateWithYear = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso))

/** Leaves the year out only when it is the current one. */
export function formatShortDate(iso: string) {
  const date = new Date(iso)
  return (date.getFullYear() === new Date().getFullYear() ? shortDate : shortDateWithYear).format(date)
}

export function formatRelative(iso: string, now = Date.now()) {
  const diffMs = new Date(iso).getTime() - now
  const minutes = Math.round(diffMs / 60_000)
  if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return relative.format(hours, 'hour')
  return relative.format(Math.round(hours / 24), 'day')
}

export const isDueSoon = (iso: string, now = Date.now()) => {
  const diff = new Date(iso).getTime() - now
  return diff > 0 && diff < 3 * 24 * 60 * 60 * 1000
}

// <input type="datetime-local"> works in local wall-clock time without an offset.
export function toLocalInputValue(iso: string) {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export const fromLocalInputValue = (value: string) => new Date(value).toISOString()

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')
