import { isLateSql, personSql, statusSql, TARGET_SUBMISSION_JOIN, TARGETS_CTE } from './sql.js';

const COLUMNS = `
  a.id, a.course_id AS "courseId", a.submission_type AS "submissionType",
  a.title, a.description, a.onedrive_url AS "onedriveUrl", a.due_date AS "dueDate",
  a.target_type AS "targetType", a.created_at AS "createdAt", a.updated_at AS "updatedAt",
  COALESCE((SELECT array_agg(ag.group_id::text ORDER BY ag.group_id)
            FROM assignment_groups ag WHERE ag.assignment_id = a.id), '{}') AS "groupIds"`;

const SUBMISSION_COLUMNS = `
  s.acknowledged_at AS "acknowledgedAt", ${personSql('au')} AS "acknowledgedBy",
  s.confirmed_at AS "confirmedAt", ${personSql('cu')} AS "confirmedBy", s.notes`;

export async function findById(db, id) {
  const { rows } = await db.query(`SELECT ${COLUMNS} FROM assignments a WHERE a.id = $1`, [id]);
  return rows[0] ?? null;
}

export async function listForCourse(db, courseId) {
  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM assignments a WHERE a.course_id = $1 ORDER BY a.due_date, a.title`,
    [courseId],
  );
  return rows;
}

export async function lockById(db, id) {
  const { rows } = await db.query('SELECT id FROM assignments WHERE id = $1 FOR UPDATE', [id]);
  return rows.length > 0;
}

export async function lockByIdShared(db, id) {
  const { rows } = await db.query('SELECT id FROM assignments WHERE id = $1 FOR SHARE', [id]);
  return rows.length > 0;
}

export async function hasSubmissions(db, id) {
  const { rowCount } = await db.query('SELECT 1 FROM submissions WHERE assignment_id = $1 LIMIT 1', [id]);
  return rowCount > 0;
}

// One row per group or student who owes a submission, for a whole course or a single assignment.
export async function submissionRows(db, { courseId, assignmentId = null }) {
  const { rows } = await db.query(
    `WITH ${TARGETS_CTE}
     SELECT t.assignment_id AS "assignmentId",
            CASE WHEN t.group_id IS NULL THEN 'STUDENT' ELSE 'GROUP' END AS "ownerType",
            COALESCE(t.group_id, t.student_id) AS "ownerId",
            COALESCE(g.name, u.full_name) AS "ownerName",
            u.student_code AS "studentCode",
            (SELECT json_agg(json_build_object('id', m.id, 'fullName', m.full_name, 'studentCode', m.student_code,
                                               'memberRole', gm.member_role)
                             ORDER BY gm.member_role = 'LEADER' DESC, gm.joined_at, m.full_name)
             FROM group_members gm JOIN users m ON m.id = gm.user_id WHERE gm.group_id = t.group_id) AS members,
            ${statusSql('s', 'a')} AS status, ${isLateSql('s', 'a')} AS "isLate",
            ${SUBMISSION_COLUMNS}
     FROM targets t
     JOIN assignments a ON a.id = t.assignment_id
     LEFT JOIN groups g ON g.id = t.group_id
     LEFT JOIN users u ON u.id = t.student_id
     ${TARGET_SUBMISSION_JOIN}
     LEFT JOIN users au ON au.id = s.acknowledged_by
     LEFT JOIN users cu ON cu.id = s.confirmed_by
     WHERE a.course_id = $1 AND ($2::uuid IS NULL OR a.id = $2)
     ORDER BY COALESCE(g.name, u.full_name)`,
    [courseId, assignmentId],
  );
  return rows;
}

// Assignments a student can see in their enrolled courses, each with the state of their own
// submission or their group's. Ungrouped students see group work aimed at ALL as NO_GROUP. Work the
// group confirmed before this student joined isn't theirs, so it is NOT_ASSIGNED.
export async function listForStudent(db, { userId, courseId = null, assignmentId = null }) {
  const { rows } = await db.query(
    `SELECT ${COLUMNS},
            CASE WHEN a.submission_type = 'GROUP' AND gm.group_id IS NULL THEN 'NO_GROUP'
                 WHEN a.submission_type = 'GROUP' AND s.confirmed_at < gm.joined_at THEN 'NOT_ASSIGNED'
                 ELSE ${statusSql('s', 'a')} END AS status,
            ${isLateSql('s', 'a')} AS "isLate",
            (a.submission_type = 'INDIVIDUAL' OR COALESCE(gm.member_role = 'LEADER', false)) AS "canSubmit",
            COALESCE(s.status = 'ACKNOWLEDGED' AND s.acknowledged_by = $1, false) AS "acknowledgedByMe",
            ${SUBMISSION_COLUMNS}
     FROM assignments a
     JOIN enrollments e ON e.course_id = a.course_id AND e.student_id = $1
     LEFT JOIN group_members gm ON gm.course_id = a.course_id AND gm.user_id = $1
     LEFT JOIN submissions s ON s.assignment_id = a.id
       AND ((a.submission_type = 'GROUP' AND s.group_id = gm.group_id)
         OR (a.submission_type = 'INDIVIDUAL' AND s.student_id = $1))
     LEFT JOIN users au ON au.id = s.acknowledged_by
     LEFT JOIN users cu ON cu.id = s.confirmed_by
     WHERE (a.target_type = 'ALL'
            OR EXISTS (SELECT 1 FROM assignment_groups ag WHERE ag.assignment_id = a.id AND ag.group_id = gm.group_id))
       AND ($2::uuid IS NULL OR a.course_id = $2)
       AND ($3::uuid IS NULL OR a.id = $3)
     ORDER BY a.due_date, a.title`,
    [userId, courseId, assignmentId],
  );
  return rows;
}

export async function insert(db, { courseId, submissionType, title, description, onedriveUrl, dueDate, targetType, createdBy }) {
  const { rows } = await db.query(
    `INSERT INTO assignments (course_id, submission_type, title, description, onedrive_url, due_date, target_type, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [courseId, submissionType, title, description, onedriveUrl, dueDate, targetType, createdBy],
  );
  return rows[0].id;
}

const UPDATABLE = {
  submissionType: 'submission_type',
  title: 'title',
  description: 'description',
  onedriveUrl: 'onedrive_url',
  dueDate: 'due_date',
  targetType: 'target_type',
};

export async function update(db, id, changes) {
  const entries = Object.entries(UPDATABLE).filter(([key]) => changes[key] !== undefined);
  if (entries.length === 0) return;
  const sets = entries.map(([, column], i) => `${column} = $${i + 2}`).join(', ');
  await db.query(`UPDATE assignments SET ${sets} WHERE id = $1`, [id, ...entries.map(([key]) => changes[key])]);
}

export async function replaceTargets(db, assignmentId, groupIds) {
  await db.query('DELETE FROM assignment_groups WHERE assignment_id = $1', [assignmentId]);
  if (groupIds.length === 0) return;
  await db.query(
    `INSERT INTO assignment_groups (assignment_id, group_id, course_id)
     SELECT a.id, target.group_id, a.course_id
     FROM assignments a, unnest($2::uuid[]) AS target(group_id) WHERE a.id = $1`,
    [assignmentId, groupIds],
  );
}

export async function countCourseGroups(db, courseId, groupIds) {
  const { rows } = await db.query(
    'SELECT count(*)::int AS n FROM groups WHERE course_id = $1 AND id = ANY($2::uuid[])',
    [courseId, groupIds],
  );
  return rows[0].n;
}

export async function remove(db, id) {
  const { rowCount } = await db.query('DELETE FROM assignments WHERE id = $1', [id]);
  return rowCount > 0;
}
