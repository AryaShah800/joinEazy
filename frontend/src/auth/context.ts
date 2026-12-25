import { createContext, use } from 'react'
import type { User } from '@/lib/types'

export interface RegisterInput {
  fullName: string
  email: string
  studentCode: string
  password: string
}

export interface AuthContextValue {
  // `unavailable`: a saved session couldn't be checked because the server is down; the token is kept.
  status: 'loading' | 'authenticated' | 'anonymous' | 'unavailable'
  user: User | null
  retrySession: () => void
  /** Each way of signing in resolves to the landing page the API chose for the user's role. */
  login: (email: string, password: string) => Promise<string>
  register: (input: RegisterInput) => Promise<string>
  google: (input: { credential: string; password?: string; studentCode?: string }) => Promise<string>
  logout: () => void
  /** The user chose to sign out, so the next sign-in must not reopen their last page. */
  loggedOut: boolean
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const ctx = use(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

export function useCurrentUser() {
  const { user } = useAuth()
  if (!user) throw new Error('useCurrentUser requires an authenticated route')
  return user
}

export const homePathFor = (user: User) => (user.role === 'ADMIN' ? '/professor' : '/student')

/** Returns to the page a signed-out visitor asked for, as long as it belongs to their role. */
export function pathAfterSignIn(home: string, state: unknown) {
  const from = (state as { from?: string } | null)?.from
  const path = from?.split(/[?#]/)[0]
  return from && (path === home || path?.startsWith(`${home}/`)) ? from : home
}
