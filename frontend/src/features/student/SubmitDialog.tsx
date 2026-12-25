import { ExternalLink } from 'lucide-react'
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
import { useAcknowledge, useConfirm, useRefreshStudentData } from './queries'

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

  const refresh = useRefreshStudentData()

  function fail(err: unknown) {
    if (err instanceof ApiError && err.status === 404) {
      toast.error('Your professor changed or removed this assignment, so you can’t submit it.')
      onDone()
      return void refresh()
    }
    setError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.')
  }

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
      {step === 1 ? (
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Upload {groupName ? 'your group’s' : 'your'} work first. Files stay in OneDrive. Joineazy records the sign-off.
          </p>
          <Button variant="secondary" asChild>
            <a href={assignment.onedriveUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink />
              Open OneDrive folder
            </a>
          </Button>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 py-3">
            <Checkbox checked={uploaded} onCheckedChange={(v) => setUploaded(v === true)} className="mt-0.5" />
            <span className="text-sm font-medium text-ink">Yes, I have submitted {groupName ? 'our' : 'my'} work to OneDrive</span>
          </label>
        </div>
      ) : (
        <div className="space-y-5">
          <dl className="divide-y divide-line text-sm">
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-muted">Assignment</dt>
              <dd className="text-right font-medium text-ink">{assignment.title}</dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-muted">Submitting as</dt>
              <dd className="text-right font-medium text-ink">{groupName ?? user.fullName}</dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-muted">Due</dt>
              <dd className="text-right">
                <Mono>{formatDateTime(assignment.dueDate)}</Mono>
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="shrink-0 text-muted">OneDrive</dt>
              <dd className="min-w-0 text-right">
                <a
                  href={assignment.onedriveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="-my-2.5 block min-h-10 min-w-10 truncate py-2.5 text-[13px] text-indigo-600 underline hover:text-ink"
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
          <p className="text-[13px] text-muted">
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
          <Button key="continue" onClick={continueToStepTwo} disabled={!uploaded} loading={acknowledge.isPending}>
            Continue
          </Button>
        ) : (
          <Button key="submit" onClick={confirmFinal} loading={confirm.isPending}>
            Submit
          </Button>
        )}
      </DialogFooter>
    </DialogContent>
  )
}
