import { useState, type FormEvent, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { homePathFor, useAuth } from '@/auth/context'
import { GoogleButton } from '@/components/GoogleButton'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import { ApiError } from '@/lib/api'

type Step = { credential: string; needs: 'password' | 'studentCode'; message: string }

const NEEDS: Record<string, Step['needs'] | undefined> = {
  LINK_REQUIRED: 'password',
  STUDENT_ID_REQUIRED: 'studentCode',
}

/**
 * Wraps a sign-in or sign-up form and adds the Google button under it. When the API needs one more
 * detail (a student ID, or the password of an existing account), that question replaces the form.
 */
export function GoogleAuth({ text, children }: { text?: 'signin_with' | 'signup_with'; children: ReactNode }) {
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
      const user = await google({ credential, ...extra })
      const from = (location.state as { from?: string } | null)?.from
      navigate(from && from.startsWith(homePathFor(user)) ? from : homePathFor(user), { replace: true })
    } catch (err) {
      const needs = err instanceof ApiError ? NEEDS[err.code] : undefined
      if (needs) {
        setValue('')
        setStep({ credential, needs, message: (err as ApiError).message })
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
      <>
        {children}
        <GoogleButton text={text} onCredential={(credential) => void submit(credential)} />
        {alert}
      </>
    )
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (step) void submit(step.credential, { [step.needs]: value })
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <p role="status" className="text-sm text-slate-600">
        {step.message}
      </p>
      <Field label={step.needs === 'password' ? 'Password' : 'Student ID'}>
        {(props) => (
          <Input
            {...props}
            type={step.needs === 'password' ? 'password' : 'text'}
            autoComplete={step.needs === 'password' ? 'current-password' : 'off'}
            className={step.needs === 'studentCode' ? 'font-mono uppercase' : undefined}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoFocus
            required
          />
        )}
      </Field>
      {alert}
      <Button type="submit" className="w-full" loading={pending}>
        Continue
      </Button>
      <Button
        variant="secondary"
        className="w-full"
        disabled={pending}
        onClick={() => {
          setStep(null)
          setError(null)
        }}
      >
        Cancel
      </Button>
    </form>
  )
}
