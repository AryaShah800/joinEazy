import { ServerCrash } from 'lucide-react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { Button } from '@/components/ui/button'
import { EmptyState, Skeleton } from '@/components/ui/misc'
import type { Role } from '@/lib/types'
import { LandingPage } from '@/pages/LandingPage'
import { homePathFor, pathAfterSignIn, useAuth } from './context'

function FullPageSkeleton() {
  return (
    <div className="flex min-h-dvh" aria-busy="true" aria-label="Loading">
      <div className="hidden w-60 border-r border-line bg-white p-4 lg:block">
        <Skeleton className="h-6 w-28" />
        <div className="mt-8 space-y-2">
          <Skeleton className="h-8" />
          <Skeleton className="h-8" />
          <Skeleton className="h-8" />
        </div>
      </div>
      <div className="flex-1 p-8">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="mt-6 h-40" />
      </div>
    </div>
  )
}

function ServerUnavailable() {
  const { retrySession, logout } = useAuth()
  return (
    <div className="grid min-h-dvh place-items-center bg-page p-4">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white">
        <EmptyState
          icon={<ServerCrash />}
          title="Can’t reach Joineazy"
          action={
            <div className="flex gap-2">
              <Button onClick={retrySession}>Try again</Button>
              <Button variant="secondary" onClick={logout}>Sign out</Button>
            </div>
          }
        >
          The server isn’t responding right now. You’re still signed in, so try again in a moment.
        </EmptyState>
      </div>
    </div>
  )
}

export function RequireRole({ role }: { role: Role }) {
  const { status, user, loggedOut } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <FullPageSkeleton />
  if (status === 'unavailable') return <ServerUnavailable />
  if (!user) {
    if (loggedOut) return <Navigate to="/" replace />
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search + location.hash }} />
  }
  if (user.role !== role) return <Navigate to={homePathFor(user)} replace />
  return <Outlet />
}

export function PublicOnly() {
  const { status, user } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <FullPageSkeleton />
  if (status === 'unavailable') return <ServerUnavailable />
  // Signing in re-renders this guard before the form navigates, so it must honour the requested page too.
  if (user) return <Navigate to={pathAfterSignIn(homePathFor(user), location.state)} replace />
  return <Outlet />
}

export function Home() {
  const { status, user } = useAuth()
  if (status === 'loading') return <FullPageSkeleton />
  if (status === 'unavailable') return <ServerUnavailable />
  return user ? <Navigate to={homePathFor(user)} replace /> : <LandingPage />
}
