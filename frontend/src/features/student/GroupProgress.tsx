import { ChartNoAxesColumn } from 'lucide-react'
import { Activity, type ActivityEntry } from '@/components/Activity'
import { SegmentedProgress, StatusLegend, type Segment } from '@/components/status'
import { Mono, Panel, Skeleton } from '@/components/ui/misc'
import { Button } from '@/components/ui/button'
import { useStudentAssignments } from './queries'

export function GroupProgress({ segments }: { segments: Segment[] }) {
  const done = segments.filter((s) => s.status === 'SUBMITTED').length
  return (
    <Panel className="p-5">
      <h2 className="section-heading"><ChartNoAxesColumn />Term progress</h2>
      <div className="mt-4 flex items-baseline gap-2">
        <Mono className="text-4xl font-semibold tracking-tight">{done}/{segments.length}</Mono>
        <span className="text-muted">submitted</span>
        {segments.length > 0 && <Mono className="ml-auto">{Math.round(100 * done / segments.length)}%</Mono>}
      </div>
      <SegmentedProgress className="my-4 h-3.5" segments={segments} />
      <StatusLegend statuses={[...new Set(segments.map((s) => s.status))]} />
    </Panel>
  )
}

export function GroupActivity({ showProgress = false }: { showProgress?: boolean }) {
  const { data, isPending, isError, refetch } = useStudentAssignments()
  if (isPending) return <Skeleton className="h-56" />
  if (isError) return <Button variant="secondary" onClick={() => refetch()}>Retry loading group activity</Button>

  const events: ActivityEntry[] = []
  for (const { id, title, submission: s } of data.assignments) {
    if (s.acknowledgedAt && s.acknowledgedBy) {
      events.push({ id: id + '-upload', time: s.acknowledgedAt, person: s.acknowledgedBy.fullName, assignment: title, upload: true })
    }
    if (s.confirmedAt && s.confirmedBy) {
      events.push({ id, time: s.confirmedAt, person: s.confirmedBy.fullName, assignment: title })
    }
  }
  return (
    <>
      {showProgress && <GroupProgress segments={data.assignments.map((a) => ({ key: a.id, label: a.title, status: a.submission.status }))} />}
      <Activity title="Group activity" entries={events} />
    </>
  )
}
