import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { Field, Input, Textarea } from '@/components/ui/field'
import { ApiError } from '@/lib/api'
import { useCreateCourse, type CourseInput } from './queries'

export function CourseFormDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && <CourseForm onCancel={() => onOpenChange(false)} />}
    </Dialog>
  )
}

function CourseForm({ onCancel }: { onCancel: () => void }) {
  const navigate = useNavigate()
  const create = useCreateCourse()
  const [input, setInput] = useState<CourseInput>({ code: '', title: '', description: '' })
  const [errors, setErrors] = useState<Partial<Record<keyof CourseInput | 'form', string>>>({})

  const set = (key: keyof CourseInput, value: string) => {
    setInput((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }))
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const found: typeof errors = {}
    if (!/^[A-Za-z0-9-]{2,12}$/.test(input.code.trim())) found.code = 'Use 2–12 letters, digits or dashes, like CS301.'
    if (input.title.trim().length < 3) found.title = 'Title must be at least 3 characters.'
    if (Object.keys(found).length) return setErrors(found)
    create.mutate(input, {
      onSuccess: ({ course }) => {
        toast.success(`Created ${course.title}`)
        navigate(`/professor/courses/${course.id}`)
      },
      onError: (err) => {
        if (!(err instanceof ApiError)) return setErrors({ form: 'Something went wrong. Try again.' })
        setErrors(
          err.status === 409
            ? { code: err.message }
            : {
                code: err.fieldError('code'),
                title: err.fieldError('title'),
                description: err.fieldError('description'),
                form: err.details ? undefined : err.message,
              },
        )
      },
    })
  }

  return (
    <DialogContent title="New course" description="Students can enrol as soon as you create it.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Field label="Course code" error={errors.code}>
          {(p) => <Input {...p} value={input.code} maxLength={12} placeholder="CS301" className="uppercase placeholder:normal-case" onChange={(e) => set('code', e.target.value)} />}
        </Field>
        <Field label="Title" error={errors.title}>
          {(p) => <Input {...p} value={input.title} maxLength={120} placeholder="Full-Stack Engineering" onChange={(e) => set('title', e.target.value)} />}
        </Field>
        <Field label="Description (optional)" error={errors.description}>
          {(p) => <Textarea {...p} value={input.description} maxLength={500} placeholder="What will students learn?" onChange={(e) => set('description', e.target.value)} />}
        </Field>
        {errors.form && <p role="alert" className="text-sm text-rose-600">{errors.form}</p>}
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={onCancel} disabled={create.isPending}>Cancel</Button>
          <Button type="submit" loading={create.isPending}>Create course</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
