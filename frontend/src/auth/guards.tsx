import { Navigate, Outlet, useLocation } from 'react-router'
import { Skeleton } from '@/components/ui/misc'
import type { Role } from '@/lib/types'
import { homePathFor, useAuth } from './context'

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

export function RequireRole({ role }: { role: Role }) {
  const { status, user } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <FullPageSkeleton />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (user.role !== role) return <Navigate to={homePathFor(user)} replace />
  return <Outlet />
}

export function PublicOnly() {
  const { status, user } = useAuth()
  if (status === 'loading') return <FullPageSkeleton />
  if (user) return <Navigate to={homePathFor(user)} replace />
  return <Outlet />
}

export function HomeRedirect() {
  const { status, user } = useAuth()
  if (status === 'loading') return <FullPageSkeleton />
  return <Navigate to={user ? homePathFor(user) : '/login'} replace />
}
