import { query } from '../config/db.js';

const PUBLIC_COLUMNS = `id, full_name AS "fullName", email, student_code AS "studentCode", role, created_at AS "createdAt"`;

export async function createStudent({ fullName, email, studentCode, passwordHash }) {
  const { rows } = await query(
    `INSERT INTO users (full_name, email, student_code, password_hash, role)
     VALUES ($1, $2, $3, $4, 'STUDENT')
     RETURNING ${PUBLIC_COLUMNS}`,
    [fullName, email, studentCode, passwordHash],
  );
  return rows[0];
}

export async function findByEmailWithHash(email) {
  const { rows } = await query(`SELECT ${PUBLIC_COLUMNS}, password_hash AS "passwordHash" FROM users WHERE email = $1`, [
    email,
  ]);
  return rows[0] ?? null;
}

export async function findById(id) {
  const { rows } = await query(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

export async function findByIdentifier(db, identifier) {
  const { rows } = await db.query(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE email = lower($1) OR student_code = upper($1)`, [
    identifier,
  ]);
  return rows[0] ?? null;
}
