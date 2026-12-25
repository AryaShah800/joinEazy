import { useQuery } from '@tanstack/react-query'
import { ArrowRight, ServerCog } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { pathAfterSignIn, useAuth } from '@/auth/context'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import { useSlowFlag } from '@/hooks/useSlowFlag'
import { ApiError, apiFetch } from '@/lib/api'
import { authInput, authSubmit } from './AuthLayout'
import { GoogleAuth } from './GoogleAuth'
import { Portrait } from './Portrait'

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

  const notice = slow && (
    <div role="status" className="mt-4 flex gap-2 text-muted">
      <ServerCog className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>The server is starting up. This can take up to a minute.</p>
    </div>
  )

  const demos = (
    <div
      role="group"
      aria-label="Demo accounts"
      className="relative mt-3 grid grid-cols-2 gap-3 after:absolute after:top-1/2 after:left-1/2 after:h-5 after:w-px after:-translate-y-1/2 after:bg-white/25"
    >
      {(['student', 'professor'] as const).map((role) => (
        <Button
          key={role}
          variant="ghost"
          className="min-h-11 px-1 py-1.5 text-[13px] font-medium text-slate-200 hover:bg-white/10 hover:text-white active:bg-white/15 sm:text-sm [&_svg]:size-7"
          onClick={() => signInAsDemo(role)}
          loading={pending === role}
          disabled={pending !== null}
        >
          {pending !== role && <Portrait role={role} />}
          {role === 'student' ? 'Demo student' : 'Demo professor'}
        </Button>
      ))}
    </div>
  )

  return (
    <GoogleAuth notice={notice} demos={demos}>
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <Field label="Email" error={fieldErrors.email}>
          {(props) => (
            <Input
              {...props}
              className={authInput}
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
              className={authInput}
              type="password"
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
        <Button type="submit" className={authSubmit} loading={pending === 'form'} disabled={pending !== null}>
          Sign in <ArrowRight aria-hidden />
        </Button>
        {error && (
          <p role="alert" className="text-sm text-rose-600">
            {error}
          </p>
        )}
      </form>
    </GoogleAuth>
  )
}
