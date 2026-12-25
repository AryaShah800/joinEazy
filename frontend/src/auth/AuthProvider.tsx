import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { ApiError, apiFetch, setUnauthorizedHandler, tokenStore } from '@/lib/api'
import type { User } from '@/lib/types'
import { AuthContext, type AuthContextValue } from './context'

interface Session {
  token: string
  user: User
  redirectTo: string
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AuthContextValue['status']>(() => (tokenStore.get() ? 'loading' : 'anonymous'))

  const [loggedOut, setLoggedOut] = useState(false)

  const signOut = useCallback(() => {
    tokenStore.clear()
    queryClient.clear()
    setUser(null)
    setStatus('anonymous')
  }, [queryClient])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      signOut()
      toast.error('Your session has expired. Sign in again to continue.')
    })
    return () => setUnauthorizedHandler(null)
  }, [signOut])

  const logout = useCallback(() => {
    // Leaving never waits for the server; keepalive lets the request finish if the tab closes.
    if (tokenStore.get()) apiFetch('/auth/logout', { method: 'POST', keepalive: true }).catch(() => {})
    setLoggedOut(true)
    signOut()
  }, [signOut])

  const [sessionCheck, setSessionCheck] = useState(0)
  const retrySession = useCallback(() => {
    setStatus('loading')
    setSessionCheck((n) => n + 1)
  }, [])

  useEffect(() => {
    if (!tokenStore.get()) return
    apiFetch<{ user: User }>('/auth/me')
      .then(({ user }) => {
        setUser(user)
        setStatus('authenticated')
      })
      // Only a rejected token ends the session; an outage or network error must not log the user out.
      .catch((err) => (err instanceof ApiError && err.status === 401 ? signOut() : setStatus('unavailable')))
  }, [signOut, sessionCheck])

  // Query keys aren't scoped by user, so a new identity must never inherit the previous one's cache.
  const accept = useCallback(
    (result: Session) => {
      queryClient.clear()
      tokenStore.set(result.token)
      setUser(result.user)
      setStatus('authenticated')
      setLoggedOut(false)
      return result.redirectTo
    },
    [queryClient],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      login: (email, password) =>
        apiFetch<Session>('/auth/login', { method: 'POST', body: { email, password } }).then(accept),
      register: (input) =>
        apiFetch<Session>('/auth/register', { method: 'POST', body: input }).then(accept),
      google: (input) =>
        apiFetch<Session>('/auth/google', { method: 'POST', body: input }).then(accept),
      loggedOut,
      logout,
      retrySession,
    }),
    [status, user, loggedOut, accept, logout, retrySession],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
