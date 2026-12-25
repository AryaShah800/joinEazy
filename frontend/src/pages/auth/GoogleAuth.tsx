import { useState, type FormEvent, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { pathAfterSignIn, useAuth } from '@/auth/context'
import { GoogleButton } from '@/components/GoogleButton'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import { ApiError } from '@/lib/api'
import { AuthLayout, authInput, authRow, authSubmit } from './AuthLayout'

type Step = { credential: string; needs: 'password' | 'studentCode'; message: string }

const NEEDS: Record<string, Step['needs'] | undefined> = {
  LINK_REQUIRED: 'password',
  STUDENT_ID_REQUIRED: 'studentCode',
}

interface Props {
  text?: 'signin_with' | 'signup_with'
  children: ReactNode
  notice?: ReactNode
}

/**
 * Wraps a sign-in or sign-up form and adds the Google button under it. When the API needs one more
 * detail (a student ID, or the password of an existing account), that question replaces the form.
 */
export function GoogleAuth({ text, children, notice }: Props) {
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
    <p role="alert" className="col-span-full mt-3 text-sm text-rose-600">
      {error}
    </p>
  )

  if (!step) {
    return (
      <AuthLayout title={registering ? 'Create a student account' : 'Sign in'} registering={registering}>
        {children}
        <div className={authRow}>
          <div className="min-w-0 max-w-[400px]">
            <GoogleButton text={text} onCredential={(credential) => void submit(credential)} />
          </div>
        </div>
        {alert}
        {notice}
      </AuthLayout>
    )
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (step) void submit(step.credential, { [step.needs]: value })
  }

  return (
    <AuthLayout title={step.needs === 'password' ? 'Link Google account' : 'Create a student account'} registering={registering}>
      <form onSubmit={onSubmit} className={`${authRow} items-start border-b border-line py-6 md:py-10`}>
        <p role="status" className="col-span-full text-slate-200">{step.message}</p>
        <Field label={step.needs === 'password' ? 'Password' : 'Student ID'}>
          {(props) => (
            <Input
              {...props}
              type={step.needs === 'password' ? 'password' : 'text'}
              placeholder={step.needs === 'studentCode' ? 'ST-201' : undefined}
              autoComplete={step.needs === 'password' ? 'current-password' : 'off'}
              className={step.needs === 'studentCode' ? `${authInput} font-mono uppercase` : authInput}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoFocus
              required
            />
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3 md:col-span-2 md:justify-self-end">
          <Button type="submit" className={`${authSubmit} justify-center md:w-44`} loading={pending}>
            Continue
          </Button>
          <Button
            variant="secondary"
            className="min-h-12 border-slate-400 bg-transparent text-white hover:border-white hover:bg-white/10 active:bg-white/15 md:mt-[26px] md:w-44"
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
