import { ClipboardList, UsersRound } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { EmptyState, Panel, Skeleton, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/misc'
import { GroupActivity } from '@/features/student/GroupProgress'
import { AssignmentCard } from '@/features/student/AssignmentCard'
import { useStudentAssignments } from '@/features/student/queries'
import type { StudentAssignment } from '@/lib/types'

const isOpen = (a: StudentAssignment) => a.submission.status !== 'SUBMITTED'

export function StudentAssignmentsPage() {
  const { data, isPending, isError, refetch } = useStudentAssignments()

  if (isPending) {
    return (
      <>
        <PageHeader title="Assignments" />
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-44 rounded-xl" />
          ))}
        </div>
      </>
    )
  }

  if (isError) {
    return (
      <>
        <PageHeader title="Assignments" />
        <Panel>
          <EmptyState icon={<ClipboardList />} title="Assignments didn’t load" action={<Button onClick={() => refetch()}>Try again</Button>}>
            Check your connection, then try again.
          </EmptyState>
        </Panel>
      </>
    )
  }

  const { assignments, group } = data
  const open = assignments.filter(isOpen).sort((a, b) => Date.parse(a.dueDate) - Date.parse(b.dueDate))
  const done = assignments.filter((a) => !isOpen(a))
  const list = (items: StudentAssignment[], empty: string) =>
    items.length ? (
      <div className="space-y-3">
        {items.map((a) => (
          <AssignmentCard key={a.id} assignment={a} groupName={group?.name ?? null} />
        ))}
      </div>
    ) : (
      <Panel>
        <EmptyState icon={<ClipboardList />} title={empty} />
      </Panel>
    )

  return (
    <>
      <PageHeader
        title="Assignments"
        description={group ? `Submitting as ${group.name}` : 'You’ll need a group before you can submit.'}
      />

      {!group && (
        <div className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-amber-900">
            Submissions are confirmed per group. Create a group, or ask a classmate to add you with your student ID.
          </p>
          <Button size="sm" asChild>
            <Link to="/student/group">
              <UsersRound />
              Set up your group
            </Link>
          </Button>
        </div>
      )}

      {assignments.length === 0 ? (
        <Panel>
          <EmptyState icon={<ClipboardList />} title="No assignments yet">
            When your professor posts work for your group, it will show up here.
          </EmptyState>
        </Panel>
      ) : (
        <div className={group ? "workspace-grid" : undefined}>
          <Tabs defaultValue="open" className="min-w-0">
            <TabsList className="mb-4">
              <TabsTrigger value="open">To do ({open.length})</TabsTrigger>
              <TabsTrigger value="done">Submitted ({done.length})</TabsTrigger>
              <TabsTrigger value="all">All ({assignments.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="open">{list(open, 'Everything is submitted')}</TabsContent>
            <TabsContent value="done">{list(done, 'Nothing submitted yet')}</TabsContent>
            <TabsContent value="all">{list(assignments, 'No assignments yet')}</TabsContent>
          </Tabs>
          {group && <aside className="space-y-5"><GroupActivity showProgress /></aside>}
        </div>
      )}
    </>
  )
}
