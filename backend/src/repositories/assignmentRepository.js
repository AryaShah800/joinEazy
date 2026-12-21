import { isLateSql, personSql, statusSql, TARGETS_CTE } from './sql.js';

const COLUMNS = `
  a.id, a.title, a.description, a.onedrive_url AS "onedriveUrl", a.due_date AS "dueDate",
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

export async function lockById(db, id) {
  const { rows } = await db.query('SELECT id FROM assignments WHERE id = $1 FOR UPDATE', [id]);
  return rows.length > 0;
}

export async function lockByIdShared(db, id) {
  const { rows } = await db.query('SELECT id FROM assignments WHERE id = $1 FOR SHARE', [id]);
  return rows.length > 0;
}

export async function listWithCounts(db) {
  const { rows } = await db.query(`
    WITH ${TARGETS_CTE},
    stats AS (
      SELECT t.assignment_id,
             count(*)::int AS targeted,
             count(s.id) FILTER (WHERE s.status = 'SUBMITTED')::int AS submitted
      FROM targets t
      LEFT JOIN submissions s ON s.assignment_id = t.assignment_id AND s.group_id = t.group_id
      GROUP BY t.assignment_id
    )
    SELECT ${COLUMNS},
           COALESCE(st.targeted, 0) AS "targetedGroups",
           COALESCE(st.submitted, 0) AS "submittedGroups"
    FROM assignments a
    LEFT JOIN stats st ON st.assignment_id = a.id
    ORDER BY a.due_date, a.title`);
  return rows;
}

export async function groupStatuses(db, assignmentId) {
  const { rows } = await db.query(
    `WITH ${TARGETS_CTE}
     SELECT g.id AS "groupId", g.name,
            (SELECT count(*)::int FROM group_members gm WHERE gm.group_id = g.id) AS "memberCount",
            ${statusSql('s', 'a')} AS status, ${isLateSql('s', 'a')} AS "isLate",
            ${SUBMISSION_COLUMNS}
     FROM targets t
     JOIN assignments a ON a.id = t.assignment_id
     JOIN groups g ON g.id = t.group_id
     LEFT JOIN submissions s ON s.assignment_id = t.assignment_id AND s.group_id = t.group_id
     LEFT JOIN users au ON au.id = s.acknowledged_by
     LEFT JOIN users cu ON cu.id = s.confirmed_by
     WHERE t.assignment_id = $1
     ORDER BY g.name`,
    [assignmentId],
  );
  return rows;
}

// Assignments visible to a group (ALL + targeted), with that group's submission state.
// groupId may be null for an ungrouped student, who sees ALL assignments only.
export async function listForGroup(db, { groupId, userId, assignmentId = null }) {
  const { rows } = await db.query(
    `SELECT ${COLUMNS},
            CASE WHEN $1::uuid IS NULL THEN 'NO_GROUP' ELSE ${statusSql('s', 'a')} END AS status,
            ${isLateSql('s', 'a')} AS "isLate",
            COALESCE(s.status = 'ACKNOWLEDGED' AND s.acknowledged_by = $2, false) AS "acknowledgedByMe",
            ${SUBMISSION_COLUMNS}
     FROM assignments a
     LEFT JOIN submissions s ON s.assignment_id = a.id AND s.group_id = $1
     LEFT JOIN users au ON au.id = s.acknowledged_by
     LEFT JOIN users cu ON cu.id = s.confirmed_by
     WHERE (a.target_type = 'ALL'
            OR EXISTS (SELECT 1 FROM assignment_groups ag WHERE ag.assignment_id = a.id AND ag.group_id = $1))
       AND ($3::uuid IS NULL OR a.id = $3)
     ORDER BY a.due_date, a.title`,
    [groupId, userId, assignmentId],
  );
  return rows;
}

export async function insert(db, { title, description, onedriveUrl, dueDate, targetType, createdBy }) {
  const { rows } = await db.query(
    `INSERT INTO assignments (title, description, onedrive_url, due_date, target_type, created_by)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [title, description, onedriveUrl, dueDate, targetType, createdBy],
  );
  return rows[0].id;
}

const UPDATABLE = {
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
    `INSERT INTO assignment_groups (assignment_id, group_id)
     SELECT $1, unnest($2::uuid[])`,
    [assignmentId, groupIds],
  );
}

export async function countExistingGroups(db, groupIds) {
  const { rows } = await db.query('SELECT count(*)::int AS n FROM groups WHERE id = ANY($1::uuid[])', [groupIds]);
  return rows[0].n;
}

export async function remove(db, id) {
  const { rowCount } = await db.query('DELETE FROM assignments WHERE id = $1', [id]);
  return rowCount > 0;
}
