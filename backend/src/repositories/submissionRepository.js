export async function find(db, { assignmentId, groupId }) {
  const { rows } = await db.query(
    `SELECT status, acknowledged_by AS "acknowledgedBy" FROM submissions
     WHERE assignment_id = $1 AND group_id = $2`,
    [assignmentId, groupId],
  );
  return rows[0] ?? null;
}

// Step 1. Re-acknowledging an unconfirmed row hands step 2 to the new student;
// a SUBMITTED row is never touched, so the RETURNING set comes back empty.
export async function acknowledge(db, { assignmentId, groupId, userId }) {
  const { rowCount } = await db.query(
    `INSERT INTO submissions (assignment_id, group_id, status, acknowledged_by, acknowledged_at)
     VALUES ($1, $2, 'ACKNOWLEDGED', $3, clock_timestamp())
     ON CONFLICT (assignment_id, group_id) DO UPDATE
       SET acknowledged_by = EXCLUDED.acknowledged_by, acknowledged_at = clock_timestamp()
       WHERE submissions.status = 'ACKNOWLEDGED'
     RETURNING id`,
    [assignmentId, groupId, userId],
  );
  return rowCount > 0;
}

// Step 2. Only the student who completed step 1 can confirm.
export async function confirm(db, { assignmentId, groupId, userId, notes }) {
  const { rowCount } = await db.query(
    `UPDATE submissions
     SET status = 'SUBMITTED', confirmed_by = $3, confirmed_at = clock_timestamp(), notes = $4
     WHERE assignment_id = $1 AND group_id = $2 AND status = 'ACKNOWLEDGED' AND acknowledged_by = $3`,
    [assignmentId, groupId, userId, notes ?? null],
  );
  return rowCount > 0;
}
