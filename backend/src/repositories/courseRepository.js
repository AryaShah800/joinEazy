import { statusSql, TARGET_SUBMISSION_JOIN, TARGETS_CTE } from './sql.js';

const COLUMNS = `
  c.id, c.code, c.title, c.description, c.created_at AS "createdAt",
  json_build_object('id', p.id, 'fullName', p.full_name) AS professor,
  (SELECT count(*)::int FROM enrollments e WHERE e.course_id = c.id) AS "studentCount"`;

export async function findById(db, id) {
  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM courses c JOIN users p ON p.id = c.professor_id WHERE c.id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function isEnrolled(db, courseId, studentId) {
  const { rowCount } = await db.query('SELECT 1 FROM enrollments WHERE course_id = $1 AND student_id = $2', [
    courseId,
    studentId,
  ]);
  return rowCount > 0;
}

export async function enroll(db, courseId, studentId) {
  await db.query('INSERT INTO enrollments (course_id, student_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [
    courseId,
    studentId,
  ]);
}

export async function insert(db, { code, title, description, professorId }) {
  const { rows } = await db.query(
    'INSERT INTO courses (code, title, description, professor_id) VALUES ($1, $2, $3, $4) RETURNING id',
    [code, title, description, professorId],
  );
  return rows[0].id;
}

// Every course, with whether this student is enrolled and which group they belong to there.
export async function listForStudent(db, studentId) {
  const { rows } = await db.query(
    `SELECT ${COLUMNS}, me.student_id IS NOT NULL AS enrolled,
            CASE WHEN g.id IS NULL THEN NULL
                 ELSE json_build_object('id', g.id, 'name', g.name, 'memberRole', gm.member_role) END AS "group"
     FROM courses c
     JOIN users p ON p.id = c.professor_id
     LEFT JOIN enrollments me ON me.course_id = c.id AND me.student_id = $1
     LEFT JOIN group_members gm ON gm.course_id = c.id AND gm.user_id = $1
     LEFT JOIN groups g ON g.id = gm.group_id
     ORDER BY c.code`,
    [studentId],
  );
  return rows;
}

export async function listForProfessor(db, professorId) {
  const { rows } = await db.query(
    `WITH ${TARGETS_CTE},
     owed AS (
       SELECT a.course_id, ${statusSql('s', 'a')} AS status
       FROM targets t
       JOIN assignments a ON a.id = t.assignment_id
       ${TARGET_SUBMISSION_JOIN}
     ),
     stats AS (
       SELECT course_id,
              json_build_object(
                'submitted', count(*) FILTER (WHERE status = 'SUBMITTED'),
                'acknowledged', count(*) FILTER (WHERE status = 'ACKNOWLEDGED'),
                'pending', count(*) FILTER (WHERE status = 'PENDING'),
                'overdue', count(*) FILTER (WHERE status = 'OVERDUE')) AS breakdown
       FROM owed GROUP BY course_id
     )
     SELECT ${COLUMNS},
            (SELECT count(*)::int FROM groups g WHERE g.course_id = c.id) AS "groupCount",
            (SELECT count(*)::int FROM assignments a WHERE a.course_id = c.id) AS "assignmentCount",
            (SELECT min(a.due_date) FROM assignments a WHERE a.course_id = c.id AND a.due_date > now()) AS "nextDueDate",
            COALESCE(st.breakdown, '{"submitted":0,"acknowledged":0,"pending":0,"overdue":0}'::json) AS "statusBreakdown"
     FROM courses c
     JOIN users p ON p.id = c.professor_id
     LEFT JOIN stats st ON st.course_id = c.id
     WHERE c.professor_id = $1
     ORDER BY c.code`,
    [professorId],
  );
  return rows;
}

export async function countDistinctStudents(db, professorId) {
  const { rows } = await db.query(
    `SELECT count(DISTINCT e.student_id)::int AS n
     FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE c.professor_id = $1`,
    [professorId],
  );
  return rows[0].n;
}

export async function studentsWithGroups(db, courseId) {
  const { rows } = await db.query(
    `SELECT u.id AS "userId", u.full_name AS "fullName", u.email, u.student_code AS "studentCode",
            CASE WHEN g.id IS NULL THEN NULL ELSE json_build_object('id', g.id, 'name', g.name) END AS "group",
            gm.member_role AS "memberRole", gm.joined_at AS "joinedAt"
     FROM enrollments e
     JOIN users u ON u.id = e.student_id
     LEFT JOIN group_members gm ON gm.course_id = e.course_id AND gm.user_id = u.id
     LEFT JOIN groups g ON g.id = gm.group_id
     WHERE e.course_id = $1
     ORDER BY u.student_code`,
    [courseId],
  );
  return rows;
}
