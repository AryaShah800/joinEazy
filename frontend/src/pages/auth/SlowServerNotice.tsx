import { ServerCog } from 'lucide-react'

export function SlowServerNotice() {
  return (
    <div role="status" className="mt-4 flex gap-2 text-muted">
      <ServerCog className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>The server is starting up. This can take up to a minute.</p>
    </div>
  )
}
