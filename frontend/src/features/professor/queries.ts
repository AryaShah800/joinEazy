import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import type {
  Assignment, AssignmentDetail, Course, CourseOverview, Group, OwedStatus, SubmissionType, TargetType, TaughtCourses,
} from '@/lib/types'

const keys = {
  all: ['professor'] as const,
  courses: ['professor', 'courses'] as const,
  course: (id: string) => ['professor', 'courses', id] as const,
  groups: (courseId: string) => ['professor', 'courses', courseId, 'groups'] as const,
  assignment: (id: string, status: OwedStatus | null) => ['professor', 'assignments', id, status] as const,
}

export const useTaughtCourses = (enabled = true) =>
  useQuery({ queryKey: keys.courses, queryFn: () => apiFetch<TaughtCourses>('/courses'), enabled })

export const useCourseOverview = (id: string) =>
  useQuery({ queryKey: keys.course(id), queryFn: () => apiFetch<CourseOverview>(`/courses/${id}`) })

export const useAssignmentDetail = (id: string, status: OwedStatus | null) =>
  useQuery({
    queryKey: keys.assignment(id, status),
    queryFn: () => apiFetch<AssignmentDetail>(`/assignments/${id}${status ? `?status=${status}` : ''}`),
    // Switching the filter keeps the current list on screen instead of flashing a skeleton.
    placeholderData: keepPreviousData,
  })

export const useCourseGroups = (courseId: string, enabled: boolean) =>
  useQuery({
    queryKey: keys.groups(courseId),
    queryFn: async () => (await apiFetch<{ groups: Group[] }>(`/courses/${courseId}/groups`)).groups,
    enabled,
  })

export interface AssignmentInput {
  title: string
  description: string
  /** Left out when an edit doesn't change them. */
  onedriveUrl?: string
  dueDate?: string
  submissionType: SubmissionType
  targetType: TargetType
  groupIds?: string[]
}

export interface CourseInput {
  code: string
  title: string
  description: string
}

function useProfessorMutation<Input, Result>(mutationFn: (input: Input) => Promise<Result>) {
  const queryClient = useQueryClient()
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.all }) })
}

export const useCreateCourse = () =>
  useProfessorMutation((input: CourseInput) => apiFetch<{ course: Course }>('/courses', { method: 'POST', body: input }))

export const useSaveAssignment = (courseId: string, id?: string) =>
  useProfessorMutation((input: AssignmentInput) =>
    id
      ? apiFetch<{ assignment: Assignment }>(`/assignments/${id}`, { method: 'PATCH', body: input })
      : apiFetch<{ assignment: Assignment }>('/assignments', { method: 'POST', body: { ...input, courseId } }),
  )

export const useDeleteAssignment = () =>
  useProfessorMutation((id: string) => apiFetch<null>(`/assignments/${id}`, { method: 'DELETE' }))
