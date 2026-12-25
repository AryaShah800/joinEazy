import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import type { Course, Group, StudentAssignment, StudentAssignmentDetail, StudentCourse, StudentCourses } from '@/lib/types'

const keys = {
  all: ['student'] as const,
  courses: ['student', 'courses'] as const,
  course: (id: string) => ['student', 'courses', id] as const,
  assignment: (id: string) => ['student', 'assignments', id] as const,
}

export const useStudentCourses = (enabled = true) =>
  useQuery({ queryKey: keys.courses, queryFn: () => apiFetch<StudentCourses>('/courses'), enabled })

export const useStudentCourse = (id: string) =>
  useQuery({ queryKey: keys.course(id), queryFn: () => apiFetch<StudentCourse>(`/courses/${id}`) })

const LIVE_REFRESH_MS = 10_000

export const useStudentAssignment = (id: string) =>
  useQuery({
    queryKey: keys.assignment(id),
    queryFn: () => apiFetch<StudentAssignmentDetail>(`/assignments/${id}`),
    // Members wait on their leader, so their page picks up the sign-off by itself.
    refetchInterval: ({ state }) => {
      const submission = state.data?.assignment.submission
      return submission && !submission.canSubmit && !['SUBMITTED', 'NOT_ASSIGNED'].includes(submission.status) ? LIVE_REFRESH_MS : false
    },
  })

export function useRefreshStudentData() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: keys.all })
}

function useStudentMutation<Input, Result>(mutationFn: (input: Input) => Promise<Result>) {
  return useMutation({ mutationFn, onSuccess: useRefreshStudentData() })
}

export const useEnroll = () =>
  useStudentMutation((courseId: string) => apiFetch<{ course: Course }>(`/courses/${courseId}/enroll`, { method: 'POST' }))

export const useCreateGroup = (courseId: string) =>
  useStudentMutation((name: string) =>
    apiFetch<{ group: Group }>(`/courses/${courseId}/groups`, { method: 'POST', body: { name } }),
  )

export const useAddMember = (groupId: string) =>
  useStudentMutation((identifier: string) =>
    apiFetch<{ group: Group }>(`/groups/${groupId}/members`, { method: 'POST', body: { identifier } }),
  )

export const useRemoveMember = (groupId: string) =>
  useStudentMutation((userId: string) =>
    apiFetch<{ group: Group | null }>(`/groups/${groupId}/members/${userId}`, { method: 'DELETE' }),
  )

type SubmissionResponse = { submission: StudentAssignment['submission'] }

export const useAcknowledge = () =>
  useStudentMutation((assignmentId: string) =>
    apiFetch<SubmissionResponse>(`/assignments/${assignmentId}/submission/acknowledge`, { method: 'POST' }),
  )

export const useConfirm = () =>
  useStudentMutation(({ assignmentId, notes }: { assignmentId: string; notes?: string }) =>
    apiFetch<SubmissionResponse>(`/assignments/${assignmentId}/submission/confirm`, {
      method: 'POST',
      body: notes ? { notes } : {},
    }),
  )
