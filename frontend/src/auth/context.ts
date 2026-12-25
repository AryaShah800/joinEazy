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
  login: (email: string, password: string) => Promise<User>
  register: (input: RegisterInput) => Promise<User>
  google: (input: { credential: string; password?: string; studentCode?: string }) => Promise<User>
  logout: () => void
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
