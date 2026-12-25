import { ArrowLeft, CircleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Today } from './layout/AppShell'
import { Button } from '@/components/ui/button'
import { EmptyState, Panel } from '@/components/ui/misc'
import { ApiError } from '@/lib/api'

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <div className="-mt-3 mb-3 flex items-center justify-between gap-4">
      <Link to={to} className="group inline-flex min-h-10 min-w-0 items-center gap-2 font-medium text-muted hover:text-indigo-700">
        <ArrowLeft className="size-4 shrink-0 transition-transform group-hover:-translate-x-0.5" aria-hidden />
        {children}
      </Link>
      <Today />
    </div>
  )
}

/** Separates "this isn't yours or is gone" (retrying won't help) from a failed request (it might). */
export function LoadError({ error, what, home, onRetry }: { error: unknown; what: string; home: string; onRetry: () => void }) {
  const unavailable = error instanceof ApiError && [400, 403, 404].includes(error.status)
  return (
    <Panel>
      <EmptyState
        icon={<CircleAlert />}
        title={unavailable ? `This ${what} isn’t available` : `The ${what} didn’t load`}
        action={
          unavailable ? (
            <Button asChild>
              <Link to={home}>Back to courses</Link>
            </Button>
          ) : (
            <Button onClick={onRetry}>Try again</Button>
          )
        }
      >
        {unavailable ? (error.status === 403 ? error.message : 'It may have been removed, or you don’t have access to it.') : 'Check your connection, then try again.'}
      </EmptyState>
    </Panel>
  )
}
