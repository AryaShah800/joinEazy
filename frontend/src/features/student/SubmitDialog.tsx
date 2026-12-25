import { ExternalLink, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useCurrentUser } from '@/auth/context'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/field'
import { Checkbox, Mono } from '@/components/ui/misc'
import { ApiError } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import type { StudentAssignment } from '@/lib/types'
import { useAcknowledge, useConfirm } from './queries'

interface SubmitDialogProps {
  assignment: StudentAssignment
  /** Null for individual work. */
  groupName: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SubmitDialog({ assignment, groupName, open, onOpenChange }: SubmitDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && <SubmitFlow assignment={assignment} groupName={groupName} onDone={() => onOpenChange(false)} />}
    </Dialog>
  )
}

function SubmitFlow({ assignment, groupName, onDone }: { assignment: StudentAssignment; groupName: string | null; onDone: () => void }) {
  // Resume at step 2 if this student already confirmed the upload earlier.
  const [step, setStep] = useState<1 | 2>(assignment.submission.acknowledgedByMe ? 2 : 1)
  const [uploaded, setUploaded] = useState(false)
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const user = useCurrentUser()
  const acknowledge = useAcknowledge()
  const confirm = useConfirm()

  const fail = (err: unknown) => setError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.')

  function continueToStepTwo() {
    setError(null)
    acknowledge.mutate(assignment.id, { onSuccess: () => setStep(2), onError: fail })
  }

  function confirmFinal() {
    setError(null)
    confirm.mutate(
      { assignmentId: assignment.id, notes: notes.trim() || undefined },
      {
        onSuccess: () => {
          toast.success(`Submitted ${assignment.title}`)
          onDone()
        },
        onError: fail,
      },
    )
  }

  return (
    <DialogContent
      title={step === 1 ? 'Acknowledge your upload' : 'Confirm submission'}
      description={`Step ${step} of 2`}
    >
      <ol className="mb-5 flex gap-1.5" aria-hidden>
        <li className="h-1 flex-1 rounded-full bg-indigo-600" />
        <li className="h-1 flex-1 overflow-hidden rounded-full bg-slate-200">
          {step === 2 && <span className="block h-full origin-left animate-fill bg-indigo-600" />}
        </li>
      </ol>

      {step === 1 ? (
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Upload {groupName ? 'your group’s' : 'your'} work to the assignment’s OneDrive folder first. Joineazy only records that you’ve
            submitted; the files themselves stay in OneDrive.
          </p>
          <Button variant="secondary" asChild>
            <a href={assignment.onedriveUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink />
              Open OneDrive folder
            </a>
          </Button>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3 has-data-[state=checked]:border-indigo-300 has-data-[state=checked]:bg-indigo-50/50">
            <Checkbox checked={uploaded} onCheckedChange={(v) => setUploaded(v === true)} className="mt-0.5" />
            <span className="text-sm font-medium text-ink">Yes, I have submitted {groupName ? 'our' : 'my'} work to OneDrive</span>
          </label>
        </div>
      ) : (
        <div className="space-y-4">
          <dl className="divide-y divide-line rounded-lg border border-line text-sm">
            <div className="flex justify-between gap-4 px-3 py-2.5">
              <dt className="text-muted">Assignment</dt>
              <dd className="text-right font-medium text-ink">{assignment.title}</dd>
            </div>
            <div className="flex justify-between gap-4 px-3 py-2.5">
              <dt className="text-muted">Submitting as</dt>
              <dd className="text-right font-medium text-ink">{groupName ?? user.fullName}</dd>
            </div>
            <div className="flex justify-between gap-4 px-3 py-2.5">
              <dt className="text-muted">Due</dt>
              <dd className="text-right">
                <Mono>{formatDateTime(assignment.dueDate)}</Mono>
              </dd>
            </div>
            <div className="flex justify-between gap-4 px-3 py-2.5">
              <dt className="shrink-0 text-muted">OneDrive</dt>
              <dd className="min-w-0 text-right">
                <a
                  href={assignment.onedriveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block truncate font-mono text-[0.8125rem] text-indigo-600 hover:underline"
                >
                  {assignment.onedriveUrl.replace(/^https:\/\//, '')}
                </a>
              </dd>
            </div>
          </dl>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="submission-notes" className="text-sm font-medium text-slate-700">
              Note for your professor <span className="font-normal text-muted">(optional)</span>
            </label>
            <Textarea
              id="submission-notes"
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="For example, which file is the final version."
            />
          </div>
          <p className="flex gap-2 text-xs text-muted">
            <ShieldCheck className="size-4 shrink-0 text-slate-400" aria-hidden />
            {groupName ? `This submits the work for everyone in ${groupName}.` : 'This submits your work.'} It can’t be undone.
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-rose-600">
          {error}
        </p>
      )}

      <DialogFooter>
        {step === 1 ? (
          <Button onClick={continueToStepTwo} disabled={!uploaded} loading={acknowledge.isPending}>
            Continue
          </Button>
        ) : (
          <Button onClick={confirmFinal} loading={confirm.isPending}>
            Submit
          </Button>
        )}
      </DialogFooter>
    </DialogContent>
  )
}
