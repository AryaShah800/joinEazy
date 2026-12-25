// Everyone who owes a submission for each assignment: a group for group work, a student for individual work.
// ALL and INDIVIDUAL are evaluated live, so later groups and enrolments are included,
// and retargeted groups drop out of every count.
export const TARGETS_CTE = `
  targets AS (
    SELECT a.id AS assignment_id, g.id AS group_id, NULL::uuid AS student_id
    FROM assignments a JOIN groups g ON g.course_id = a.course_id
    WHERE a.submission_type = 'GROUP' AND a.target_type = 'ALL'
    UNION ALL
    SELECT a.id, ag.group_id, NULL
    FROM assignments a JOIN assignment_groups ag ON ag.assignment_id = a.id
    WHERE a.submission_type = 'GROUP' AND a.target_type = 'SPECIFIC_GROUPS'
    UNION ALL
    SELECT a.id, NULL, e.student_id
    FROM assignments a JOIN enrollments e ON e.course_id = a.course_id
    WHERE a.submission_type = 'INDIVIDUAL'
  )`;

export const TARGET_SUBMISSION_JOIN = `
  LEFT JOIN submissions s ON s.assignment_id = t.assignment_id
    AND (s.group_id = t.group_id OR s.student_id = t.student_id)`;

export const statusSql = (s, a) => `CASE
    WHEN ${s}.status = 'SUBMITTED' THEN 'SUBMITTED'
    WHEN ${s}.status = 'ACKNOWLEDGED' THEN 'ACKNOWLEDGED'
    WHEN ${a}.due_date < now() THEN 'OVERDUE'
    ELSE 'PENDING'
  END`;

// Started work is late from the deadline until it is confirmed, and stays late if confirmed after it.
export const isLateSql = (s, a) => `(${s}.id IS NOT NULL AND COALESCE(${s}.confirmed_at, now()) > ${a}.due_date)`;

export const personSql = (u) =>
  `CASE WHEN ${u}.id IS NULL THEN NULL
        ELSE json_build_object('id', ${u}.id, 'fullName', ${u}.full_name, 'studentCode', ${u}.student_code) END`;
