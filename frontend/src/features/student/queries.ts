import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import type { Group, StudentAssignment, StudentAssignmentsResponse, StudentProgress } from '@/lib/types'

export const studentKeys = {
  all: ['student'] as const,
  progress: ['student', 'progress'] as const,
  assignments: ['student', 'assignments'] as const,
  group: ['student', 'group'] as const,
}

export const useStudentProgress = () =>
  useQuery({ queryKey: studentKeys.progress, queryFn: () => apiFetch<StudentProgress>('/analytics/student-progress') })

export const useStudentAssignments = () =>
  useQuery({
    queryKey: studentKeys.assignments,
    queryFn: () => apiFetch<StudentAssignmentsResponse>('/assignments'),
  })

export const useMyGroup = () =>
  useQuery({
    queryKey: studentKeys.group,
    queryFn: async () => (await apiFetch<{ groups: Group[] }>('/groups')).groups[0] ?? null,
  })

function useInvalidateStudent() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: studentKeys.all })
}

export function useCreateGroup() {
  const invalidate = useInvalidateStudent()
  return useMutation({
    mutationFn: (name: string) => apiFetch<{ group: Group }>('/groups', { method: 'POST', body: { name } }),
    onSuccess: invalidate,
  })
}

export function useAddMember(groupId: string) {
  const invalidate = useInvalidateStudent()
  return useMutation({
    mutationFn: (identifier: string) =>
      apiFetch<{ group: Group }>(`/groups/${groupId}/members`, { method: 'POST', body: { identifier } }),
    onSuccess: invalidate,
  })
}

export function useRemoveMember(groupId: string) {
  const invalidate = useInvalidateStudent()
  return useMutation({
    mutationFn: (userId: string) =>
      apiFetch<{ group: Group | null }>(`/groups/${groupId}/members/${userId}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  })
}

type SubmissionResponse = { submission: StudentAssignment['submission'] }

export function useAcknowledge() {
  const invalidate = useInvalidateStudent()
  return useMutation({
    mutationFn: (assignmentId: string) =>
      apiFetch<SubmissionResponse>(`/assignments/${assignmentId}/submission/acknowledge`, { method: 'POST' }),
    onSuccess: invalidate,
  })
}

export function useConfirm() {
  const invalidate = useInvalidateStudent()
  return useMutation({
    mutationFn: ({ assignmentId, notes }: { assignmentId: string; notes?: string }) =>
      apiFetch<SubmissionResponse>(`/assignments/${assignmentId}/submission/confirm`, {
        method: 'POST',
        body: notes ? { notes } : {},
      }),
    onSuccess: invalidate,
  })
}
