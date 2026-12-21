// Every (assignment, group) pair an assignment currently targets. ALL is evaluated live,
// so groups formed later are included and retargeted groups drop out of every count.
export const TARGETS_CTE = `
  targets AS (
    SELECT a.id AS assignment_id, g.id AS group_id
    FROM assignments a CROSS JOIN groups g
    WHERE a.target_type = 'ALL'
    UNION ALL
    SELECT ag.assignment_id, ag.group_id
    FROM assignment_groups ag
    JOIN assignments a ON a.id = ag.assignment_id
    WHERE a.target_type = 'SPECIFIC_GROUPS'
  )`;

export const statusSql = (s, a) => `CASE
    WHEN ${s}.status = 'SUBMITTED' THEN 'SUBMITTED'
    WHEN ${a}.due_date < now() THEN 'OVERDUE'
    WHEN ${s}.status = 'ACKNOWLEDGED' THEN 'ACKNOWLEDGED'
    ELSE 'PENDING'
  END`;

export const isLateSql = (s, a) => `COALESCE(${s}.confirmed_at > ${a}.due_date, false)`;

export const personSql = (u) =>
  `CASE WHEN ${u}.id IS NULL THEN NULL
        ELSE json_build_object('id', ${u}.id, 'fullName', ${u}.full_name, 'studentCode', ${u}.student_code) END`;
