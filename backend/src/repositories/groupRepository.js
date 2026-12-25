const GROUP_SELECT = `
  SELECT g.id, g.course_id AS "courseId", g.name, g.created_by AS "createdBy", g.created_at AS "createdAt",
         COALESCE(json_agg(json_build_object(
           'userId', u.id, 'fullName', u.full_name, 'email', u.email, 'studentCode', u.student_code,
           'memberRole', gm.member_role, 'joinedAt', gm.joined_at
         ) ORDER BY gm.member_role = 'LEADER' DESC, gm.joined_at, u.full_name)
         FILTER (WHERE u.id IS NOT NULL), '[]') AS members
  FROM groups g
  LEFT JOIN group_members gm ON gm.group_id = g.id
  LEFT JOIN users u ON u.id = gm.user_id`;

export async function listForCourse(db, courseId) {
  const { rows } = await db.query(`${GROUP_SELECT} WHERE g.course_id = $1 GROUP BY g.id ORDER BY g.name`, [courseId]);
  return rows;
}

export async function findById(db, groupId) {
  const { rows } = await db.query(`${GROUP_SELECT} WHERE g.id = $1 GROUP BY g.id`, [groupId]);
  return rows[0] ?? null;
}

export async function findForUser(db, courseId, userId) {
  const { rows } = await db.query(
    `${GROUP_SELECT} WHERE g.id = (SELECT group_id FROM group_members WHERE course_id = $1 AND user_id = $2) GROUP BY g.id`,
    [courseId, userId],
  );
  return rows[0] ?? null;
}

export async function lockGroup(db, groupId) {
  const { rows } = await db.query('SELECT id, course_id AS "courseId" FROM groups WHERE id = $1 FOR UPDATE', [groupId]);
  return rows[0] ?? null;
}

export async function lockGroupShared(db, groupId) {
  await db.query('SELECT id FROM groups WHERE id = $1 FOR SHARE', [groupId]);
}

export async function findMembership(db, courseId, userId) {
  const { rows } = await db.query(
    'SELECT group_id AS "groupId", member_role AS "memberRole" FROM group_members WHERE course_id = $1 AND user_id = $2',
    [courseId, userId],
  );
  return rows[0] ?? null;
}

export async function insertGroup(db, { courseId, name, createdBy }) {
  const { rows } = await db.query('INSERT INTO groups (course_id, name, created_by) VALUES ($1, $2, $3) RETURNING id', [
    courseId,
    name,
    createdBy,
  ]);
  return rows[0].id;
}

export async function insertMember(db, { groupId, courseId, userId, memberRole }) {
  await db.query('INSERT INTO group_members (group_id, course_id, user_id, member_role) VALUES ($1, $2, $3, $4)', [
    groupId,
    courseId,
    userId,
    memberRole,
  ]);
}

export async function deleteMember(db, { groupId, userId }) {
  await db.query('DELETE FROM group_members WHERE group_id = $1 AND user_id = $2', [groupId, userId]);
}

export async function promoteLongestStandingMember(db, groupId) {
  await db.query(
    `UPDATE group_members SET member_role = 'LEADER'
     WHERE (group_id, user_id) = (
       SELECT group_id, user_id FROM group_members WHERE group_id = $1 ORDER BY joined_at, user_id LIMIT 1
     )`,
    [groupId],
  );
}

export async function countMembers(db, groupId) {
  const { rows } = await db.query('SELECT count(*)::int AS n FROM group_members WHERE group_id = $1', [groupId]);
  return rows[0].n;
}

export async function hasSubmissions(db, groupId) {
  const { rows } = await db.query('SELECT EXISTS (SELECT 1 FROM submissions WHERE group_id = $1) AS has', [groupId]);
  return rows[0].has;
}

export async function deleteGroup(db, groupId) {
  await db.query('DELETE FROM groups WHERE id = $1', [groupId]);
}
