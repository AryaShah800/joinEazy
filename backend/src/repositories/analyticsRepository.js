import { isLateSql, personSql, statusSql, TARGETS_CTE } from './sql.js';

export async function targetedPairs(db) {
  const { rows } = await db.query(`
    WITH ${TARGETS_CTE}
    SELECT t.assignment_id AS "assignmentId", t.group_id AS "groupId",
           ${statusSql('s', 'a')} AS status, ${isLateSql('s', 'a')} AS "isLate",
           s.confirmed_at AS "confirmedAt", ${personSql('cu')} AS "confirmedBy"
    FROM targets t
    JOIN assignments a ON a.id = t.assignment_id
    LEFT JOIN submissions s ON s.assignment_id = t.assignment_id AND s.group_id = t.group_id
    LEFT JOIN users cu ON cu.id = s.confirmed_by`);
  return rows;
}

export async function assignmentHeaders(db) {
  const { rows } = await db.query(`
    SELECT id, title, due_date AS "dueDate", target_type AS "targetType"
    FROM assignments ORDER BY due_date, title`);
  return rows;
}

export async function studentsWithGroups(db) {
  const { rows } = await db.query(`
    SELECT u.id AS "userId", u.full_name AS "fullName", u.email, u.student_code AS "studentCode",
           CASE WHEN g.id IS NULL THEN NULL ELSE json_build_object('id', g.id, 'name', g.name) END AS "group",
           gm.member_role AS "memberRole"
    FROM users u
    LEFT JOIN group_members gm ON gm.user_id = u.id
    LEFT JOIN groups g ON g.id = gm.group_id
    WHERE u.role = 'STUDENT'
    ORDER BY u.student_code`);
  return rows;
}
