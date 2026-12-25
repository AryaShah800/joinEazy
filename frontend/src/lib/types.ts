export type Role = 'STUDENT' | 'ADMIN'

export interface User {
  id: string
  fullName: string
  email: string
  studentCode: string | null
  role: Role
  createdAt: string
}

export interface Person {
  id: string
  fullName: string
  studentCode: string | null
}

export interface GroupMember {
  userId: string
  fullName: string
  email: string
  studentCode: string
  memberRole: 'LEADER' | 'MEMBER'
  joinedAt: string
}

export interface Group {
  id: string
  courseId: string
  name: string
  createdBy: string
  createdAt: string
  members: GroupMember[]
}

export type TargetType = 'ALL' | 'SPECIFIC_GROUPS'
export type SubmissionType = 'INDIVIDUAL' | 'GROUP'

/** The states a submission that someone owes can be in; professors filter by these. */
export type OwedStatus = 'SUBMITTED' | 'ACKNOWLEDGED' | 'PENDING' | 'OVERDUE'
export type SubmissionStatus = OwedStatus | 'NO_GROUP' | 'NOT_ASSIGNED'

export interface Course {
  id: string
  code: string
  title: string
  description: string
  createdAt: string
  professor: { id: string; fullName: string }
  studentCount: number
}

export interface Assignment {
  id: string
  courseId: string
  submissionType: SubmissionType
  title: string
  description: string
  onedriveUrl: string
  dueDate: string
  targetType: TargetType
  groupIds: string[]
  createdAt: string
  updatedAt: string
}

interface SignOff {
  isLate: boolean
  acknowledgedAt: string | null
  acknowledgedBy: Person | null
  confirmedAt: string | null
  confirmedBy: Person | null
  notes: string | null
}

export interface StudentAssignment extends Assignment {
  submission: SignOff & { status: SubmissionStatus; canSubmit: boolean; acknowledgedByMe: boolean }
}

export interface StudentTotals {
  assigned: number
  submitted: number
  acknowledged: number
  pending: number
  overdue: number
  late: number
  percent: number
}

export interface StudentCourseCard extends Course {
  group: { id: string; name: string; memberRole: 'LEADER' | 'MEMBER' } | null
  totals: StudentTotals
  assignments: (Pick<Assignment, 'id' | 'title' | 'dueDate' | 'submissionType'> & {
    status: SubmissionStatus
    isLate: boolean
  })[]
}

export interface StudentCourses {
  courses: StudentCourseCard[]
  available: Course[]
}

export interface StudentCourse {
  course: Course
  group: Group | null
  totals: StudentTotals
  assignments: StudentAssignment[]
}

export interface StudentAssignmentDetail {
  course: Course
  group: Group | null
  assignment: StudentAssignment
}

export interface StatusBreakdown {
  submitted: number
  acknowledged: number
  pending: number
  overdue: number
}

export interface TaughtCourse extends Course {
  groupCount: number
  assignmentCount: number
  nextDueDate: string | null
  statusBreakdown: StatusBreakdown
  expected: number
  submitted: number
  completionRate: number
}

export interface TaughtCourses {
  courses: TaughtCourse[]
  /** Distinct students: someone enrolled in two of the courses counts once. */
  studentCount: number
}

/** One group or student who owes a submission. */
export interface SubmissionRow extends SignOff {
  assignmentId: string
  ownerType: 'GROUP' | 'STUDENT'
  ownerId: string
  ownerName: string
  studentCode: string | null
  members: (Person & { memberRole: 'LEADER' | 'MEMBER' })[] | null
  status: OwedStatus
}

export interface AssignmentDetail {
  course: Course
  assignment: Assignment
  counts: Record<OwedStatus, number>
  submissions: SubmissionRow[]
}

export interface MatrixCell {
  assignmentId: string
  status: SubmissionStatus
  isLate: boolean
  confirmedAt: string | null
  confirmedBy: Person | null
}

interface MatrixTotals {
  targeted: number
  submitted: number
  rate: number
  statuses: MatrixCell[]
}

export interface CourseAssignment extends Assignment {
  targeted: number
  submitted: number
  rate: number
}

export interface CourseOverview {
  course: Course
  kpis: {
    assignments: number
    groups: number
    students: number
    ungroupedStudents: number
    expected: number
    submitted: number
    completionRate: number
  }
  statusBreakdown: StatusBreakdown
  assignments: CourseAssignment[]
  submissions: SubmissionRow[]
  /** Group work only. */
  groupMatrix: (MatrixTotals & { groupId: string; name: string; members: GroupMember[] })[]
  studentMatrix: (MatrixTotals & {
    userId: string
    fullName: string
    email: string
    studentCode: string
    group: { id: string; name: string } | null
    memberRole: 'LEADER' | 'MEMBER' | null
  })[]
}
