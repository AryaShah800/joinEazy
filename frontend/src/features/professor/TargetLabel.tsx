import type { Assignment } from '@/lib/types'

export function TargetLabel({ assignment }: { assignment: Pick<Assignment, 'targetType' | 'groupIds' | 'submissionType'> }) {
  if (assignment.targetType === 'ALL') {
    return <span className="text-slate-600">{assignment.submissionType === 'GROUP' ? 'All groups' : 'All students'}</span>
  }
  const count = assignment.groupIds.length
  return (
    <span className="text-slate-600">
      {count} {count === 1 ? 'group' : 'groups'}
    </span>
  )
}
