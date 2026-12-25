// A submission is owned by a group or by one student. The column comes from this fixed list, never from input.
const OWNER_COLUMN = { GROUP: 'group_id', INDIVIDUAL: 'student_id' };

export async function find(db, { assignmentId, type, ownerId }) {
  const { rows } = await db.query(
    `SELECT status, acknowledged_by AS "acknowledgedBy" FROM submissions
     WHERE assignment_id = $1 AND ${OWNER_COLUMN[type]} = $2`,
    [assignmentId, ownerId],
  );
  return rows[0] ?? null;
}

// Step 1. Re-acknowledging an unconfirmed row hands step 2 to the group's new leader;
// a SUBMITTED row is never touched, so the RETURNING set comes back empty.
export async function acknowledge(db, { assignmentId, type, ownerId, userId }) {
  const column = OWNER_COLUMN[type];
  const { rowCount } = await db.query(
    `INSERT INTO submissions (assignment_id, ${column}, status, acknowledged_by, acknowledged_at)
     VALUES ($1, $2, 'ACKNOWLEDGED', $3, clock_timestamp())
     ON CONFLICT (assignment_id, ${column}) DO UPDATE
       SET acknowledged_by = EXCLUDED.acknowledged_by, acknowledged_at = clock_timestamp()
       WHERE submissions.status = 'ACKNOWLEDGED'
     RETURNING id`,
    [assignmentId, ownerId, userId],
  );
  return rowCount > 0;
}

// Step 2. Only the student who completed step 1 can confirm.
export async function confirm(db, { assignmentId, type, ownerId, userId, notes }) {
  const { rowCount } = await db.query(
    `UPDATE submissions
     SET status = 'SUBMITTED', confirmed_by = $3, confirmed_at = clock_timestamp(), notes = $4
     WHERE assignment_id = $1 AND ${OWNER_COLUMN[type]} = $2 AND status = 'ACKNOWLEDGED' AND acknowledged_by = $3`,
    [assignmentId, ownerId, userId, notes ?? null],
  );
  return rowCount > 0;
}
