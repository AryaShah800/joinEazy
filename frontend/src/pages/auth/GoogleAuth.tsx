import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { pathAfterSignIn, useAuth } from '@/auth/context'
import { GoogleButton } from '@/components/GoogleButton'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import { ApiError } from '@/lib/api'
import { AuthLayout, authSubmit } from './AuthLayout'
import { PasswordInput } from './PasswordInput'

type Step = { credential: string; needs: 'password' | 'studentCode'; message: string }

const NEEDS: Record<string, Step['needs'] | undefined> = {
  LINK_REQUIRED: 'password',
  STUDENT_ID_REQUIRED: 'studentCode',
}

interface Props {
  text?: 'signin_with' | 'signup_with'
  children: ReactNode
  demos?: ReactNode
  notice?: ReactNode
}

/**
 * Wraps a sign-in or sign-up form and adds the Google button under it. When the API needs one more
 * detail (a student ID, or the password of an existing account), that question replaces the form.
 */
export function GoogleAuth({ text, children, demos, notice }: Props) {
  const registering = text === 'signup_with'
  const { google } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [step, setStep] = useState<Step | null>(null)
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function submit(credential: string, extra?: { password?: string; studentCode?: string }) {
    setError(null)
    setPending(true)
    try {
      const home = await google({ credential, ...extra })
      navigate(pathAfterSignIn(home, location.state), { replace: true })
    } catch (err) {
      const needs = err instanceof ApiError ? NEEDS[err.code] : undefined
      if (needs && err instanceof ApiError) {
        setValue('')
        setStep({ credential, needs, message: err.message })
      } else {
        setError(err instanceof ApiError ? (err.fieldError('studentCode') ?? err.message) : 'Google sign-in failed. Try again.')
      }
      setPending(false)
    }
  }

  const alert = error && (
    <p role="alert" className="mt-3 text-sm text-rose-600">
      {error}
    </p>
  )

  if (!step) {
    return (
      <AuthLayout title={registering ? 'Create a student account' : 'Sign in to Joineazy'}>
        {children}
        <div className="[&>div]:mt-0">
          {/* GoogleButton renders nothing when unavailable and an empty slot while loading. */}
          <span className="flex h-10 items-center gap-4 text-sm text-muted last:hidden has-[+div:empty]:invisible [@media(min-height:720px)]:h-12">
            <span className="h-px flex-1 bg-slate-300" />
            or
            <span className="h-px flex-1 bg-slate-300" />
          </span>
          <GoogleButton text={text} onCredential={(credential) => void submit(credential)} />
        </div>
        {alert}
        <p className="mt-1 text-center text-muted">
          {registering ? 'Already registered?' : 'New student?'}{' '}
          <Link
            to={registering ? '/login' : '/register'}
            className="inline-flex min-h-11 min-w-11 items-center font-semibold text-indigo-600 underline underline-offset-4 hover:text-indigo-700"
          >
            {registering ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
        {demos}
        {notice}
      </AuthLayout>
    )
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (step) void submit(step.credential, { [step.needs]: value })
  }

  const needsPassword = step.needs === 'password'
  const StepInput = needsPassword ? PasswordInput : Input

  return (
    <AuthLayout title={needsPassword ? 'Link Google account' : 'Create a student account'}>
      <form key={step.needs} onSubmit={onSubmit} className="flex flex-col gap-4">
        <p role="status" className="text-muted">{step.message}</p>
        <Field label={needsPassword ? 'Password' : 'Student ID'}>
          {(props) => (
            <StepInput
              {...props}
              placeholder={needsPassword ? undefined : 'ST-201'}
              autoComplete={needsPassword ? 'current-password' : 'off'}
              className={needsPassword ? undefined : 'font-mono uppercase'}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoFocus
              required
            />
          )}
        </Field>
        <div className="grid gap-2">
          <Button type="submit" className={authSubmit} loading={pending}>
            Continue
          </Button>
          <Button
            variant="ghost"
            className="min-h-11"
            disabled={pending}
            onClick={() => {
              setStep(null)
              setError(null)
            }}
          >
            Cancel
          </Button>
        </div>
        {alert}
      </form>
      {notice}
    </AuthLayout>
  )
}
