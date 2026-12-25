import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { Field, Input, Textarea } from '@/components/ui/field'
import { Checkbox, Skeleton } from '@/components/ui/misc'
import { ApiError } from '@/lib/api'
import { fromLocalInputValue, toLocalInputValue } from '@/lib/format'
import type { Assignment, SubmissionType, TargetType } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useCourseGroups, useSaveAssignment, type AssignmentInput } from './queries'

interface AssignmentFormDialogProps {
  courseId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  assignment?: Assignment
  /** True once anyone has started submitting; the API refuses a type change from then on. */
  typeLocked?: boolean
}

export function AssignmentFormDialog({ courseId, open, onOpenChange, assignment, typeLocked = false }: AssignmentFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && <AssignmentForm courseId={courseId} assignment={assignment} typeLocked={typeLocked} onDone={() => onOpenChange(false)} />}
    </Dialog>
  )
}

type Errors = Partial<Record<keyof AssignmentInput | 'form', string>>

function validate(values: Omit<AssignmentInput, 'dueDate'> & { dueLocal: string }): Errors {
  const errors: Errors = {}
  if (values.title.trim().length < 3) errors.title = 'Title must be at least 3 characters.'
  if (!values.description.trim()) errors.description = 'Add a description.'
  if (!/^https:\/\/\S+\.\S+/.test(values.onedriveUrl.trim())) errors.onedriveUrl = 'Enter a link that starts with https://'
  if (!values.dueLocal) errors.dueDate = 'Pick a due date and time.'
  if (values.targetType === 'SPECIFIC_GROUPS' && !values.groupIds?.length) errors.groupIds = 'Select at least one group.'
  return errors
}

function AssignmentForm({ courseId, assignment, typeLocked, onDone }: { courseId: string; assignment?: Assignment; typeLocked: boolean; onDone: () => void }) {
  const editing = Boolean(assignment)
  const [title, setTitle] = useState(assignment?.title ?? '')
  const [description, setDescription] = useState(assignment?.description ?? '')
  const [onedriveUrl, setOnedriveUrl] = useState(assignment?.onedriveUrl ?? '')
  const [dueLocal, setDueLocal] = useState(assignment ? toLocalInputValue(assignment.dueDate) : '')
  const [submissionType, setSubmissionType] = useState<SubmissionType>(assignment?.submissionType ?? 'GROUP')
  const [chosenTarget, setTargetType] = useState<TargetType>(assignment?.targetType ?? 'ALL')
  const [groupIds, setGroupIds] = useState<string[]>(assignment?.groupIds ?? [])
  const [errors, setErrors] = useState<Errors>({})
  const targetType = submissionType === 'INDIVIDUAL' ? 'ALL' : chosenTarget
  const groups = useCourseGroups(courseId, targetType === 'SPECIFIC_GROUPS')
  const save = useSaveAssignment(courseId, assignment?.id)

  const clear = (field: keyof Errors) => setErrors((e) => ({ ...e, [field]: undefined, form: undefined }))

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const found = validate({ title, description, onedriveUrl, dueLocal, submissionType, targetType, groupIds })
    if (Object.keys(found).length) return setErrors(found)

    const input: AssignmentInput = {
      title: title.trim(),
      description: description.trim(),
      onedriveUrl: onedriveUrl.trim(),
      dueDate: fromLocalInputValue(dueLocal),
      submissionType,
      targetType,
      ...(targetType === 'SPECIFIC_GROUPS' && { groupIds }),
    }
    save.mutate(input, {
      onSuccess: ({ assignment: saved }) => {
        toast.success(editing ? `Saved changes to ${saved.title}` : `Published ${saved.title}`)
        onDone()
      },
      onError: (err) => {
        if (!(err instanceof ApiError)) return setErrors({ form: 'Something went wrong. Try again.' })
        setErrors({
          title: err.fieldError('title'),
          description: err.fieldError('description'),
          onedriveUrl: err.fieldError('onedriveUrl'),
          dueDate: err.fieldError('dueDate'),
          groupIds: err.fieldError('groupIds'),
          form: err.details ? undefined : err.message,
        })
      },
    })
  }

  const toggleGroup = (id: string, checked: boolean) => {
    clear('groupIds')
    setGroupIds((ids) => (checked ? [...ids, id] : ids.filter((x) => x !== id)))
  }

  return (
    <DialogContent
      title={editing ? 'Edit assignment' : 'New assignment'}
      description={editing ? 'Changes apply right away for everyone it’s assigned to.' : 'Students see it as soon as you publish.'}
      className="max-w-xl"
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Field label="Title" error={errors.title}>
          {(p) => (
            <Input {...p} value={title} maxLength={120} placeholder="For example, Database Schema Design" onChange={(e) => (setTitle(e.target.value), clear('title'))} />
          )}
        </Field>
        <Field label="Description" error={errors.description}>
          {(p) => (
            <Textarea
              {...p}
              value={description}
              maxLength={2000}
              placeholder="What should students hand in?"
              onChange={(e) => (setDescription(e.target.value), clear('description'))}
            />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="OneDrive link" error={errors.onedriveUrl}>
            {(p) => (
              <Input
                {...p}
                type="url"
                inputMode="url"
                value={onedriveUrl}
                placeholder="https://1drv.ms/f/…"
                onChange={(e) => (setOnedriveUrl(e.target.value), clear('onedriveUrl'))}
              />
            )}
          </Field>
          <Field label="Due date" error={errors.dueDate}>
            {(p) => (
              <Input {...p} type="datetime-local" value={dueLocal} onChange={(e) => (setDueLocal(e.target.value), clear('dueDate'))} />
            )}
          </Field>
        </div>

        <RadioCards
          legend="Submission type"
          name="submissionType"
          value={submissionType}
          disabled={typeLocked}
          hint={typeLocked ? 'Locked, because someone has already started submitting.' : undefined}
          options={[
            ['GROUP', 'Group', 'Each group’s leader signs off.'],
            ['INDIVIDUAL', 'Individual', 'Every student signs off their own.'],
          ]}
          onChange={setSubmissionType}
        />

        {submissionType === 'GROUP' && (
        <div className="space-y-2">
          <RadioCards
            legend="Assign to"
            name="targetType"
            value={targetType}
            options={[
              ['ALL', 'All groups', 'Includes groups formed later.'],
              ['SPECIFIC_GROUPS', 'Specific groups', 'Only the groups you select.'],
            ]}
            onChange={(value) => (setTargetType(value), clear('groupIds'))}
          />

          {targetType === 'SPECIFIC_GROUPS' && (
            <div className="rounded-lg border border-line" aria-invalid={errors.groupIds ? true : undefined}>
              {groups.isPending ? (
                <div className="space-y-2 p-3">
                  <Skeleton className="h-5" />
                  <Skeleton className="h-5" />
                </div>
              ) : !groups.data?.length ? (
                <p className="p-3 text-sm text-muted">No groups exist yet. Use “All groups” so new groups get it automatically.</p>
              ) : (
                <ul className="max-h-48 divide-y divide-line overflow-y-auto">
                  {groups.data.map((g) => (
                    <li key={g.id}>
                      <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm">
                        <Checkbox checked={groupIds.includes(g.id)} onCheckedChange={(v) => toggleGroup(g.id, v === true)} />
                        <span className="flex-1 font-medium text-ink">{g.name}</span>
                        <span className="text-xs text-muted">
                          {g.members.length} {g.members.length === 1 ? 'member' : 'members'}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {errors.groupIds && <p className="text-xs text-rose-600">{errors.groupIds}</p>}
        </div>
        )}

        {errors.form && (
          <p role="alert" className="text-sm text-rose-600">
            {errors.form}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="secondary" onClick={onDone} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            {editing ? 'Save changes' : 'Publish assignment'}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}

function RadioCards<T extends string>({ legend, name, value, options, onChange, disabled, hint }: {
  legend: string
  name: string
  value: T
  options: [value: T, label: string, hint: string][]
  onChange: (value: T) => void
  disabled?: boolean
  hint?: string
}) {
  return (
    <fieldset disabled={disabled}>
      <legend className="mb-1.5 text-sm font-medium text-slate-700">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map(([option, label, description]) => (
          <label
            key={option}
            className={cn(
              'flex items-start gap-2.5 rounded-lg border p-3 text-sm transition-colors',
              disabled ? 'opacity-60' : 'cursor-pointer',
              value === option ? 'border-indigo-300 bg-indigo-50/50' : 'border-line',
            )}
          >
            <input type="radio" name={name} value={option} checked={value === option} onChange={() => onChange(option)} className="mt-0.5 accent-indigo-600" />
            <span>
              <span className="block font-medium text-ink">{label}</span>
              <span className="text-muted">{description}</span>
            </span>
          </label>
        ))}
      </div>
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </fieldset>
  )
}
