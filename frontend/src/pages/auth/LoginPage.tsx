import { ArrowRight, GraduationCap, Presentation } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import { authSubmit } from './AuthLayout'
import { GoogleAuth } from './GoogleAuth'
import { PasswordInput } from './PasswordInput'
import { SlowServerNotice } from './SlowServerNotice'
import { DEMO, useSignIn, type DemoRole } from './useSignIn'

export function LoginPage() {
  const { signIn, signInAsDemo, pending, error, clearError, slow } = useSignIn()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({})

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const found = {
      email: /^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : 'Enter a valid email address.',
      password: password ? undefined : 'Enter your password.',
    }
    setFieldErrors(found)
    if (found.email || found.password) return clearError()
    signIn({ email, password }, 'form')
  }

  function openDemo(role: DemoRole) {
    setFieldErrors({})
    setEmail(DEMO[role].email)
    setPassword(DEMO[role].password)
    signInAsDemo(role)
  }

  const demos = (
    <div
      role="group"
      aria-label="Demo accounts"
      className="mt-3 grid grid-cols-2 gap-1 border-t border-slate-300 pt-2"
    >
      {(['student', 'professor'] as const).map((role) => (
        <Button
          key={role}
          variant="ghost"
          className="min-h-11 gap-1.5 px-1 text-[13px] font-medium hover:bg-indigo-100 hover:text-indigo-700"
          onClick={() => openDemo(role)}
          loading={pending === role}
          disabled={pending !== null}
        >
          {pending !== role && (role === 'student' ? <GraduationCap aria-hidden /> : <Presentation aria-hidden />)}
          {role === 'student' ? 'Demo student' : 'Demo professor'}
        </Button>
      ))}
    </div>
  )

  return (
    <GoogleAuth notice={slow && <SlowServerNotice />} demos={demos}>
      <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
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
            <PasswordInput
              {...props}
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
