import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import type { AdminAssignment, AdminOverview, Assignment, AssignmentDetail, Group, TargetType } from '@/lib/types'

export const professorKeys = {
  all: ['professor'] as const,
  overview: ['professor', 'overview'] as const,
  assignments: ['professor', 'assignments'] as const,
  assignment: (id: string) => ['professor', 'assignments', id] as const,
  groups: ['professor', 'groups'] as const,
}

export const useAdminOverview = () =>
  useQuery({ queryKey: professorKeys.overview, queryFn: () => apiFetch<AdminOverview>('/analytics/admin-overview') })

export const useAdminAssignments = () =>
  useQuery({
    queryKey: professorKeys.assignments,
    queryFn: async () => (await apiFetch<{ assignments: AdminAssignment[] }>('/assignments')).assignments,
  })

export const useAssignmentDetail = (id: string) =>
  useQuery({ queryKey: professorKeys.assignment(id), queryFn: () => apiFetch<AssignmentDetail>(`/assignments/${id}`) })

export const useAllGroups = () =>
  useQuery({
    queryKey: professorKeys.groups,
    queryFn: async () => (await apiFetch<{ groups: Group[] }>('/groups')).groups,
  })

export interface AssignmentInput {
  title: string
  description: string
  onedriveUrl: string
  dueDate: string
  targetType: TargetType
  groupIds?: string[]
}

function useInvalidateProfessor() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: professorKeys.all })
}

export function useSaveAssignment(id?: string) {
  const invalidate = useInvalidateProfessor()
  return useMutation({
    mutationFn: (input: AssignmentInput) =>
      apiFetch<{ assignment: Assignment }>(id ? `/assignments/${id}` : '/assignments', {
        method: id ? 'PATCH' : 'POST',
        body: input,
      }),
    onSuccess: invalidate,
  })
}

export function useDeleteAssignment() {
  const invalidate = useInvalidateProfessor()
  return useMutation({
    mutationFn: (id: string) => apiFetch<null>(`/assignments/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  })
}
