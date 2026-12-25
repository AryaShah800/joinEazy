import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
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
  // The token behind what this tab is showing. Tabs share storage, so another one can replace it.
  const shownToken = useRef(tokenStore.get())

  const signOut = useCallback(() => {
    tokenStore.clear()
    shownToken.current = null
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

  // Another tab signed out or switched account: drop this one's data before it can mix with the new session.
  useEffect(() => {
    const follow = () => {
      const token = tokenStore.get()
      if (token === shownToken.current) return
      shownToken.current = token
      queryClient.clear()
      setUser(null)
      setLoggedOut(true)
      if (token) retrySession()
      else setStatus('anonymous')
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === tokenStore.key || event.key === null) follow()
    }
    window.addEventListener('storage', onStorage)
    // A page restored by the Back button missed any storage events in between.
    window.addEventListener('pageshow', follow)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('pageshow', follow)
    }
  }, [queryClient, retrySession])

  useEffect(() => {
    const token = tokenStore.get()
    if (!token) return
    apiFetch<{ user: User }>('/auth/me')
      .then(({ user }) => {
        if (token !== shownToken.current) return
        setUser(user)
        setStatus('authenticated')
        // Set when another tab switched account; left on, a later expiry here would look like signing out.
        setLoggedOut(false)
      })
      // Only a rejected token ends the session; an outage or network error must not log the user out.
      .catch((err) => {
        if (token !== shownToken.current) return
        if (err instanceof ApiError && err.status === 401) signOut()
        else setStatus('unavailable')
      })
  }, [signOut, sessionCheck])

  // Query keys aren't scoped by user, so a new identity must never inherit the previous one's cache.
  const accept = useCallback(
    (result: Session) => {
      queryClient.clear()
      tokenStore.set(result.token)
      shownToken.current = result.token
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
