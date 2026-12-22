import { LogOut, UserPlus, UsersRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { useCurrentUser } from '@/auth/context'
import { PageHeader } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Field, Input } from '@/components/ui/field'
import { EmptyState, Mono, Panel, Skeleton } from '@/components/ui/misc'
import { GroupActivity } from '@/features/student/GroupProgress'
import { useAddMember, useCreateGroup, useMyGroup, useRemoveMember } from '@/features/student/queries'
import { ApiError } from '@/lib/api'
import { formatShortDate, initials } from '@/lib/format'
import type { Group, GroupMember } from '@/lib/types'

const messageOf = (err: unknown) => (err instanceof ApiError ? err.message : 'Something went wrong. Try again.')

export function GroupPage() {
  const { data: group, isPending, isError, refetch } = useMyGroup()

  if (isPending) {
    return (
      <>
        <PageHeader title="My group" />
        <Skeleton className="h-72 rounded-xl" />
      </>
    )
  }
  if (isError) {
    return (
      <>
        <PageHeader title="My group" />
        <Panel>
          <EmptyState icon={<UsersRound />} title="Your group didn’t load" action={<Button onClick={() => refetch()}>Try again</Button>} />
        </Panel>
      </>
    )
  }
  return group ? <GroupDetails group={group} /> : <CreateGroup />
}

function CreateGroup() {
  const user = useCurrentUser()
  const createGroup = useCreateGroup()
  const [name, setName] = useState('')
  const [error, setError] = useState<string>()

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (name.trim().length < 2) return setError('Group name must be at least 2 characters.')
    createGroup.mutate(name.trim(), {
      onSuccess: ({ group }) => toast.success(`Created ${group.name}. You’re the group leader.`),
      onError: (err) => setError(messageOf(err)),
    })
  }

  return (
    <>
      <PageHeader title="My group" description="Assignments are submitted as a group." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="p-5 sm:p-6">
          <h2 className="font-semibold">Create a group</h2>
          <p className="mt-1 text-sm text-muted">You’ll be the leader, and you can add classmates by email or student ID.</p>
          <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
            <Field label="Group name" error={error}>
              {(props) => (
                <Input
                  {...props}
                  value={name}
                  maxLength={60}
                  placeholder="For example, Quantum Coders"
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
        <Panel className="p-5 sm:p-6">
          <h2 className="font-semibold">Joining an existing group?</h2>
          <p className="mt-1 text-sm text-muted">Ask any member of that group to add you with your student ID:</p>
          <Mono className="mt-4 inline-block rounded-lg border border-line bg-page px-3 py-2 text-base text-ink">
            {user.studentCode}
          </Mono>
          <p className="mt-4 text-sm text-muted">Once they add you, this page shows your group.</p>
        </Panel>
      </div>
    </>
  )
}

function GroupDetails({ group }: { group: Group }) {
  const user = useCurrentUser()
  const me = group.members.find((m) => m.userId === user.id)
  const isLeader = me?.memberRole === 'LEADER'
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
      <PageHeader
        title={group.name}
        description={`${group.members.length} ${group.members.length === 1 ? 'member' : 'members'}, created ${formatShortDate(group.createdAt)}`}
        actions={
          me && (
            <Button variant="secondary" onClick={() => setPendingRemoval(me)}>
              <LogOut />
              Leave group
            </Button>
          )
        }
      />

      <div className="workspace-grid">
        <div className="space-y-5">
          <Panel>
            <h2 className="border-b border-line px-5 py-4 text-base font-semibold">Members</h2>
            <ul className="divide-y divide-line">
              {group.members.map((m) => (
                <li key={m.userId} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700">
                    {initials(m.fullName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      <span>{m.fullName}</span>
                      {m.userId === user.id && <span className="text-xs font-normal text-muted">(you)</span>}
                      {m.memberRole === 'LEADER' && (
                        <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-xs font-medium text-indigo-700">Leader</span>
                      )}
                    </p>
                    <p className="flex flex-wrap gap-x-3 text-sm text-muted">
                      <Mono>{m.studentCode}</Mono>
                      <span>{m.email}</span>
                      <Mono className="text-xs">Joined {formatShortDate(m.joinedAt)}</Mono>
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
          </Panel>
          <AddMemberForm groupId={group.id} />
        </div>
        <aside className="space-y-5"><GroupActivity showProgress /></aside>
      </div>

      <ConfirmDialog
        open={pendingRemoval !== null}
        onOpenChange={(open) => !open && setPendingRemoval(null)}
        title={leaving ? `Leave ${group.name}?` : `Remove ${pendingRemoval?.fullName}?`}
        description={
          leaving
            ? isLeader && group.members.length > 1
              ? 'Leadership passes to the member who joined earliest. Your group keeps its submissions.'
              : 'You’ll need to join or create another group before you can confirm submissions.'
            : 'They’ll no longer see this group’s submissions. Submissions already confirmed stay with the group.'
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
      onError: (err) => setError(messageOf(err)),
    })
  }

  return (
    <Panel className="h-fit p-5">
      <h2 className="section-heading"><UserPlus />Add a member</h2>
      <p className="mt-1 text-sm text-muted">Any member can add classmates who aren’t in a group yet.</p>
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
