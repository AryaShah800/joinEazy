import { useQuery } from '@tanstack/react-query'
import { ArrowRight, ServerCog } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { pathAfterSignIn, useAuth } from '@/auth/context'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import { useSlowFlag } from '@/hooks/useSlowFlag'
import { ApiError, apiFetch } from '@/lib/api'
import { authInput, authRow, authSubmit } from './AuthLayout'
import { GoogleAuth } from './GoogleAuth'
import { Portrait } from './Portrait'

const TEACHES = [
  { code: 'CS301', color: 'course-blue', title: 'Full-Stack Engineering' },
  { code: 'CS340', color: 'course-violet', title: 'Database Systems' },
]
const STUDIES = [...TEACHES, { code: 'DS210', color: 'course-ocean', title: 'Data Visualization' }]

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

  return (
    <GoogleAuth notice={notice}>
      <ul aria-label="Demo accounts" className="divide-y divide-white/20 border-b border-white/50">
        {(['student', 'professor'] as const).map((role) => {
          const student = role === 'student'
          const courses = student ? STUDIES : TEACHES
          return (
            <li
              key={role}
              className={`group relative ${authRow} items-center py-5 max-md:grid-cols-[1fr_min(46%,9.5rem)] max-md:gap-x-2 sm:max-md:grid-cols-[1fr_12rem] md:min-h-[clamp(7rem,14vh,8.5rem)]`}
            >
              <div className="flex items-center gap-2.5 lg:gap-5">
                <Portrait role={role} />
                <div>
                  <div className="text-base leading-tight font-semibold tracking-tight sm:text-xl lg:text-2xl xl:text-[28px]">
                    {student ? 'Aarav Mehta' : 'Dr. Priya Nair'}
                  </div>
                  {student && <div className="mt-1 font-mono text-xs text-slate-300 md:text-sm">ST-101</div>}
                  <div className="mt-1 flex flex-wrap gap-x-1.5 text-xs md:hidden">
                    {courses.map(({ code, color }) => (
                      <span key={code} className={`course-code ${color}`}>{code}</span>
                    ))}
                  </div>
                </div>
              </div>
              <ul className="hidden gap-1 border-l border-white/20 pl-5 text-slate-200 md:grid lg:pl-6 xl:text-base">
                {courses.map(({ code, color, title }) => (
                  <li key={code} className="flex gap-3">
                    <span className={`course-code w-14 shrink-0 ${color}`}>{code}</span>
                    {title}
                  </li>
                ))}
              </ul>
              <Button
                className={`min-h-12 justify-between gap-1.5 px-2.5 text-[13px] text-navy after:absolute after:inset-0 hover:bg-white active:bg-slate-200 sm:px-5 sm:text-base ${student ? 'bg-[#adcaff]' : 'bg-[#f3a76b]'}`}
                onClick={() => signInAsDemo(role)}
                loading={pending === role}
                disabled={pending !== null}
              >
                {student ? 'Demo student' : 'Demo professor'}
                {pending !== role && (
                  <ArrowRight aria-hidden className="transition-transform group-hover:translate-x-1 group-focus-within:translate-x-1 max-[360px]:hidden" />
                )}
              </Button>
            </li>
          )
        })}
      </ul>

      <form onSubmit={onSubmit} className={`${authRow} items-start pt-7 md:pt-10`} noValidate>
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
        <Button
          type="submit"
          className={authSubmit}
          loading={pending === 'form'}
          disabled={pending !== null}
        >
          Sign in <ArrowRight aria-hidden />
        </Button>
        {error && (
          <p role="alert" className="text-sm text-rose-600 md:col-span-full">
            {error}
          </p>
        )}
      </form>
    </GoogleAuth>
  )
}
