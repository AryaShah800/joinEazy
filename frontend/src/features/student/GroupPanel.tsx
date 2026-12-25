import { LogOut, UserPlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { useCurrentUser } from '@/auth/context'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Field, Input } from '@/components/ui/field'
import { Mono, Panel } from '@/components/ui/misc'
import { useAddMember, useCreateGroup, useRemoveMember } from '@/features/student/queries'
import { ApiError } from '@/lib/api'
import { formatShortDate, initials } from '@/lib/format'
import type { Group, GroupMember } from '@/lib/types'

const messageOf = (err: unknown, field = '') =>
  err instanceof ApiError ? (err.fieldError(field) ?? err.message) : 'Something went wrong. Try again.'

interface GroupPanelProps {
  courseId: string
  group: Group | null
  /** Group assignments this student has credit for through the group. */
  submittedCount: number
}

export function GroupPanel({ courseId, group, submittedCount }: GroupPanelProps) {
  return group ? <GroupDetails group={group} submittedCount={submittedCount} /> : <CreateGroup courseId={courseId} />
}

function CreateGroup({ courseId }: { courseId: string }) {
  const user = useCurrentUser()
  const createGroup = useCreateGroup(courseId)
  const [name, setName] = useState('')
  const [error, setError] = useState<string>()

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (name.trim().length < 2) return setError('Group name must be at least 2 characters.')
    createGroup.mutate(name.trim(), {
      onSuccess: ({ group }) => toast.success(`Created ${group.name}. You’re the group leader.`),
      onError: (err) => setError(messageOf(err, 'name')),
    })
  }

  return (
      <div className="grid items-start gap-8 lg:grid-cols-2">
        <Panel className="p-5 sm:p-6">
          <h2 className="section-heading">Create a group</h2>
          <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
            <Field label="Group name" error={error}>
              {(props) => (
                <Input
                  {...props}
                  value={name}
                  maxLength={60}
                  onChange={(e) => {
                    setName(e.target.value)
                    setError(undefined)
                  }}
                />
              )}
            </Field>
            <Button type="submit" loading={createGroup.isPending}>
              Create group
            </Button>
          </form>
        </Panel>
        <section className="lg:pt-6">
          <h2 className="section-heading">Join a group</h2>
          <p className="mt-1 text-sm text-muted">Share your student ID</p>
          <Mono className="mt-2 block text-base font-semibold">
            {user.studentCode}
          </Mono>
        </section>
      </div>
  )
}

function GroupDetails({ group, submittedCount }: { group: Group; submittedCount: number }) {
  const user = useCurrentUser()
  const me = group.members.find((m) => m.userId === user.id)
  const isLeader = me?.memberRole === 'LEADER'
  // Members come leader first, then by when they joined, which is also the order of succession.
  const nextLeader = group.members.find((m) => m.userId !== user.id)
  const removeMember = useRemoveMember(group.id)
  const [pendingRemoval, setPendingRemoval] = useState<GroupMember | null>(null)
  const leaving = pendingRemoval?.userId === user.id

  function confirmRemoval() {
    if (!pendingRemoval) return
    removeMember.mutate(pendingRemoval.userId, {
      onSuccess: () => {
        toast.success(leaving ? `You left ${group.name}.` : `Removed ${pendingRemoval.fullName} from ${group.name}.`)
        setPendingRemoval(null)
      },
      onError: (err) => {
        toast.error(messageOf(err))
        setPendingRemoval(null)
      },
    })
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">{group.name}</h2>
          <p className="mt-0.5 text-muted">
            {group.members.length} {group.members.length === 1 ? 'member' : 'members'}, created {formatShortDate(group.createdAt)}
          </p>
        </div>
        {me && (
          <Button variant="secondary" size="sm" onClick={() => setPendingRemoval(me)}>
            <LogOut />
            Leave group
          </Button>
        )}
      </div>

      <div className="workspace-grid">
          <section>
            <h2 className="section-heading border-b border-line pb-3">Members</h2>
            <ul className="divide-y divide-line">
              {group.members.map((m) => (
                <li key={m.userId} className="flex items-center gap-3 py-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-200 text-xs font-semibold text-navy">
                    {initials(m.fullName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      <span>{m.fullName}</span>
                      {m.userId === user.id && <span className="text-xs font-normal text-muted">(you)</span>}
                      {m.memberRole === 'LEADER' && (
                        <span className="text-[13px] text-muted">Leader</span>
                      )}
                    </p>
                    <p className="flex flex-wrap gap-x-3 text-sm text-muted">
                      <Mono>{m.studentCode}</Mono>
                      <span>{m.email}</span>
                      <span>Joined {formatShortDate(m.joinedAt)}</span>
                    </p>
                  </div>
                  {isLeader && m.userId !== user.id && (
                    <Button variant="ghost" size="sm" onClick={() => setPendingRemoval(m)}>
                      Remove
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </section>
          <AddMemberForm groupId={group.id} />
      </div>

      <ConfirmDialog
        open={pendingRemoval !== null}
        onOpenChange={(open) => !open && setPendingRemoval(null)}
        title={leaving ? `Leave ${group.name}?` : `Remove ${pendingRemoval?.fullName}?`}
        description={
          leaving ? (
            <div className="space-y-3">
              {submittedCount > 0 && (
                <p className="font-medium text-ink">
                  You’ll lose credit for {submittedCount} submitted {submittedCount === 1 ? 'assignment' : 'assignments'}, even if you rejoin.
                </p>
              )}
              {isLeader && nextLeader && <p>{nextLeader.fullName} becomes the leader.</p>}
              {!submittedCount && <p>You can’t submit group work here until you’re in another group.</p>}
            </div>
          ) : (
            'They’ll lose credit for work this group has submitted, even if you add them again.'
          )
        }
        confirmLabel={leaving ? 'Leave group' : 'Remove member'}
        destructive
        pending={removeMember.isPending}
        onConfirm={confirmRemoval}
      />
    </>
  )
}

function AddMemberForm({ groupId }: { groupId: string }) {
  const addMember = useAddMember(groupId)
  const [identifier, setIdentifier] = useState('')
  const [error, setError] = useState<string>()

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!identifier.trim()) return setError('Enter a student email or ID.')
    addMember.mutate(identifier.trim(), {
      onSuccess: ({ group }) => {
        const added = group.members.at(-1)
        toast.success(`Added ${added?.fullName ?? 'student'} to ${group.name}.`)
        setIdentifier('')
      },
      onError: (err) => setError(messageOf(err, 'identifier')),
    })
  }

  return (
    <Panel className="h-fit p-5">
      <h2 className="section-heading">Add a member</h2>
      <form onSubmit={onSubmit} className="mt-4 space-y-3" noValidate>
        <Field label="Email or student ID" error={error}>
          {(props) => (
            <Input
              {...props}
              value={identifier}
              placeholder="ananya@joineazy.edu or ST-106"
              onChange={(e) => {
                setIdentifier(e.target.value)
                setError(undefined)
              }}
            />
          )}
        </Field>
        <Button type="submit" className="w-full" loading={addMember.isPending}>
          <UserPlus />
          Add member
        </Button>
      </form>
    </Panel>
  )
}
