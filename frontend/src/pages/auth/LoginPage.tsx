import { useQuery } from '@tanstack/react-query'
import { ArrowRight, GraduationCap, ServerCog, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { pathAfterSignIn, useAuth } from '@/auth/context'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import { useSlowFlag } from '@/hooks/useSlowFlag'
import { ApiError, apiFetch } from '@/lib/api'
import { AuthLayout } from './AuthLayout'
import { GoogleAuth } from './GoogleAuth'

const DEMO = {
  professor: { email: 'prof@joineazy.edu', password: 'Prof@1234' },
  student: { email: 'aarav@joineazy.edu', password: 'Student@1234' },
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({})
  const [pending, setPending] = useState<'form' | 'professor' | 'student' | null>(null)

  // Wakes a sleeping API while the visitor reads the form.
  const health = useQuery({
    queryKey: ['health'],
    queryFn: () => apiFetch<{ status: string }>('/health'),
    retry: 3,
    staleTime: Infinity,
  })
  const slow = useSlowFlag(health.isPending || pending !== null)

  async function signIn(credentials: { email: string; password: string }, source: NonNullable<typeof pending>) {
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

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const found = {
      email: /^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : 'Enter a valid email address.',
      password: password ? undefined : 'Enter your password.',
    }
    setFieldErrors(found)
    if (found.email || found.password) return setError(null)
    signIn({ email, password }, 'form')
  }

  function signInAsDemo(kind: 'professor' | 'student') {
    setFieldErrors({})
    setEmail(DEMO[kind].email)
    setPassword(DEMO[kind].password)
    signIn(DEMO[kind], kind)
  }

  return (
    <AuthLayout title="Sign in to Joineazy" subtitle="Use your university email or explore a demo workspace.">
      {slow && (
        <div role="status" className="mb-5 flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <ServerCog className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>The server is starting up after a quiet period. This can take up to a minute on the first visit.</p>
        </div>
      )}

      <GoogleAuth>
      <div className="grid grid-cols-2 gap-3 [&_button]:border-indigo-200 [&_button]:bg-indigo-50 [&_button]:px-1 [&_button]:text-[13px] [&_button]:text-indigo-700 [&_button:hover]:bg-indigo-100 sm:[&_button]:text-sm">
        <Button variant="secondary" onClick={() => signInAsDemo('student')} loading={pending === 'student'} disabled={pending !== null}>
          <UserRound />
          Demo student
        </Button>
        <Button
          variant="secondary"
          onClick={() => signInAsDemo('professor')}
          loading={pending === 'professor'}
          disabled={pending !== null}
        >
          <GraduationCap />
          Demo professor
        </Button>
      </div>

      <div className="my-6 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" />
        or sign in with email
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Email" error={fieldErrors.email}>
          {(props) => (
            <Input
              {...props}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setFieldErrors((prev) => ({ ...prev, email: undefined }))
              }}
              placeholder="you@joineazy.edu"
              required
            />
          )}
        </Field>
        <Field label="Password" error={fieldErrors.password}>
          {(props) => (
            <Input
              {...props}
              type="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setFieldErrors((prev) => ({ ...prev, password: undefined }))
              }}
              required
            />
          )}
        </Field>
        {error && (
          <p role="alert" className="text-sm text-rose-600">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" loading={pending === 'form'} disabled={pending !== null}>
          Sign in <ArrowRight />
        </Button>
      </form>
      </GoogleAuth>

      <p className="mt-6 text-center text-sm text-muted">
        New student?{' '}
        <Link to="/register" className="inline-flex min-h-10 items-center font-semibold text-indigo-700 hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  )
}
