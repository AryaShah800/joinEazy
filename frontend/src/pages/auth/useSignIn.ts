import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { pathAfterSignIn, useAuth } from '@/auth/context'
import { useSlowFlag } from '@/hooks/useSlowFlag'
import { ApiError, apiFetch } from '@/lib/api'

export type DemoRole = 'student' | 'professor'

export const DEMO: Record<DemoRole, { email: string; password: string }> = {
  student: { email: 'aarav@joineazy.edu', password: 'Student@1234' },
  professor: { email: 'prof@joineazy.edu', password: 'Prof@1234' },
}

/** Signing in from any public page: the login form, or a demo button on the login or landing page. */
export function useSignIn() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<'form' | DemoRole | null>(null)

  // Wakes a sleeping API while the visitor reads the page.
  const health = useQuery({
    queryKey: ['health'],
    queryFn: () => apiFetch<{ status: string }>('/health'),
    retry: 3,
    staleTime: Infinity,
  })
  const slow = useSlowFlag(health.isPending || pending !== null)

  async function signIn(credentials: { email: string; password: string }, source: 'form' | DemoRole) {
    setError(null)
    setPending(source)
    try {
      const home = await login(credentials.email, credentials.password)
      navigate(pathAfterSignIn(home, location.state), { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign-in failed. Try again.')
      setPending(null)
    }
  }

  return { signIn, signInAsDemo: (role: DemoRole) => signIn(DEMO[role], role), pending, error, clearError: () => setError(null), slow }
}
