import { ArrowRight } from 'lucide-react'
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useAuth, type RegisterInput } from '@/auth/context'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import { ApiError } from '@/lib/api'
import { authInput, authRow, authSubmit } from './AuthLayout'
import { GoogleAuth } from './GoogleAuth'

type Errors = Partial<Record<keyof RegisterInput | 'form', string>>

const CONFLICT_FIELD: Record<string, keyof RegisterInput> = {
  'An account with this email already exists.': 'email',
  'This student ID is already registered.': 'studentCode',
}

function validate(input: RegisterInput): Errors {
  const errors: Errors = {}
  if (input.fullName.trim().length < 2) errors.fullName = 'Enter your full name.'
  if (!/^\S+@\S+\.\S+$/.test(input.email.trim())) errors.email = 'Enter a valid email address.'
  if (!/^[A-Za-z0-9-]{3,20}$/.test(input.studentCode.trim())) errors.studentCode = 'Use 3–20 letters, digits or dashes, like ST-201.'
  if (input.password.trim().length < 8) errors.password = 'Password must be at least 8 characters, not counting spaces at the ends.'
  return errors
}

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [input, setInput] = useState<RegisterInput>({ fullName: '', email: '', studentCode: '', password: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [pending, setPending] = useState(false)

  const set = (key: keyof RegisterInput) => (e: ChangeEvent<HTMLInputElement>) => {
    setInput((prev) => ({ ...prev, [key]: e.target.value }))
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }))
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const local = validate(input)
    setErrors(local)
    if (Object.keys(local).length) return

    setPending(true)
    try {
      navigate(await register(input), { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        const conflictField = CONFLICT_FIELD[err.message]
        setErrors(
          conflictField
            ? { [conflictField]: err.message }
            : {
                fullName: err.fieldError('fullName'),
                email: err.fieldError('email'),
                studentCode: err.fieldError('studentCode'),
                password: err.fieldError('password'),
                form: err.details ? undefined : err.message,
              },
        )
      } else {
        setErrors({ form: 'Registration failed. Try again.' })
      }
      setPending(false)
    }
  }

  return (
    <GoogleAuth text="signup_with">
      <form onSubmit={onSubmit} className={`${authRow} items-start pt-6 md:gap-y-8 md:pt-10`} noValidate>
        <Field label="Full name" error={errors.fullName}>
          {(props) => <Input {...props} className={authInput} autoComplete="name" maxLength={80} value={input.fullName} onChange={set('fullName')} />}
        </Field>
        <Field label="Email" error={errors.email}>
          {(props) => (
            <Input
              {...props}
              className={authInput}
              type="email"
              autoComplete="email"
              placeholder="you@joineazy.edu"
              value={input.email}
              onChange={set('email')}
            />
          )}
        </Field>
        <Field label="Student ID" error={errors.studentCode} className="md:col-start-1">
          {(props) => (
            <Input {...props} className={`${authInput} font-mono uppercase`} placeholder="ST-201" value={input.studentCode} onChange={set('studentCode')} />
          )}
        </Field>
        <Field label="Password" error={errors.password} hint="At least 8 characters.">
          {(props) => (
            <Input {...props} className={authInput} type="password" autoComplete="new-password" value={input.password} onChange={set('password')} />
          )}
        </Field>
        <Button type="submit" className={authSubmit} loading={pending}>
          Create account <ArrowRight aria-hidden />
        </Button>
        {errors.form && (
          <p role="alert" className="text-sm text-rose-600 md:col-span-full">
            {errors.form}
          </p>
        )}
      </form>
    </GoogleAuth>
  )
}
