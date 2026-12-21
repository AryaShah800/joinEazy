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
  name: string
  createdBy: string
  createdAt: string
  members: GroupMember[]
}

export type TargetType = 'ALL' | 'SPECIFIC_GROUPS'

export type SubmissionStatus = 'SUBMITTED' | 'ACKNOWLEDGED' | 'PENDING' | 'OVERDUE' | 'NO_GROUP' | 'NOT_ASSIGNED'

export interface Assignment {
  id: string
  title: string
  description: string
  onedriveUrl: string
  dueDate: string
  targetType: TargetType
  groupIds: string[]
  createdAt: string
  updatedAt: string
}

export interface AdminAssignment extends Assignment {
  targetedGroups: number
  submittedGroups: number
}

export interface SubmissionState {
  status: SubmissionStatus
  isLate: boolean
  acknowledgedByMe: boolean
  acknowledgedAt: string | null
  acknowledgedBy: Person | null
  confirmedAt: string | null
  confirmedBy: Person | null
  notes: string | null
}

export interface StudentAssignment extends Assignment {
  submission: SubmissionState
}

export interface StudentAssignmentsResponse {
  group: { id: string; name: string } | null
  assignments: StudentAssignment[]
}

export interface GroupStatusRow {
  groupId: string
  name: string
  memberCount: number
  status: SubmissionStatus
  isLate: boolean
  acknowledgedAt: string | null
  acknowledgedBy: Person | null
  confirmedAt: string | null
  confirmedBy: Person | null
  notes: string | null
}

export interface AssignmentDetail {
  assignment: Assignment
  groups: GroupStatusRow[]
}

export interface StudentProgress {
  group: Group | null
  totals: {
    assigned: number
    submitted: number
    acknowledged: number
    pending: number
    overdue: number
    late: number
    percent: number
  }
  assignments: {
    id: string
    title: string
    dueDate: string
    status: SubmissionStatus
    isLate: boolean
    confirmedAt: string | null
    confirmedBy: Person | null
  }[]
}

export interface MatrixCell {
  assignmentId: string
  status: SubmissionStatus
  isLate: boolean
  confirmedAt: string | null
  confirmedBy: Person | null
}

export interface AdminOverview {
  kpis: {
    assignments: number
    groups: number
    students: number
    ungroupedStudents: number
    targetedPairs: number
    submittedPairs: number
    completionRate: number
  }
  statusBreakdown: { submitted: number; acknowledged: number; pending: number; overdue: number }
  completionByAssignment: {
    assignmentId: string
    title: string
    dueDate: string
    targeted: number
    submitted: number
    rate: number
  }[]
  assignments: { id: string; title: string; dueDate: string; targetType: TargetType }[]
  groupMatrix: {
    groupId: string
    name: string
    members: GroupMember[]
    targeted: number
    submitted: number
    rate: number
    statuses: MatrixCell[]
  }[]
  studentMatrix: {
    userId: string
    fullName: string
    email: string
    studentCode: string
    group: { id: string; name: string } | null
    memberRole: 'LEADER' | 'MEMBER' | null
    targeted: number
    submitted: number
    statuses: MatrixCell[]
  }[]
}
