import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { pool } from '../src/config/db.js';
import { migrate } from '../src/db/migrate.js';
import { seed, SEED_IDS } from '../src/db/seed.js';
import { count, resetDatabase } from './helpers/db.js';

const pgCode = (promise) => promise.then(() => null, (err) => err.code);

describe('migrations and seed', () => {
  beforeAll(() => resetDatabase());
  afterAll(() => pool.end());

  it('seeds the canonical demo data', async () => {
    expect(await count('users')).toBe(7);
    expect(await count("users WHERE role = 'ADMIN'")).toBe(1);
    expect(await count('groups')).toBe(3);
    expect(await count('group_members')).toBe(5);
    expect(await count('assignments')).toBe(4);
    expect(await count("assignments WHERE target_type = 'ALL'")).toBe(3);
    const { rows } = await pool.query(
      "SELECT count(*)::int AS n FROM group_members gm JOIN users u ON u.id = gm.user_id WHERE u.student_code = 'ST-106'",
    );
    expect(rows[0].n).toBe(0);
  });

  it('is idempotent when migrate and seed run again', async () => {
    const before = await Promise.all(
      ['users', 'groups', 'group_members', 'assignments', 'assignment_groups', 'submissions'].map(count),
    );
    await migrate({ silent: true });
    await seed({ silent: true });
    const after = await Promise.all(
      ['users', 'groups', 'group_members', 'assignments', 'assignment_groups', 'submissions'].map(count),
    );
    expect(after).toEqual(before);
  });

  it('allows a student in only one group', async () => {
    const code = await pgCode(
      pool.query("INSERT INTO group_members (group_id, user_id, member_role) VALUES ($1, $2, 'MEMBER')", [
        SEED_IDS.groups.cloudNine,
        SEED_IDS.users.aarav,
      ]),
    );
    expect(code).toBe('23505');
  });

  it('allows only one leader per group', async () => {
    await pool.query('DELETE FROM group_members WHERE user_id = $1', [SEED_IDS.users.ananya]);
    const code = await pgCode(
      pool.query("INSERT INTO group_members (group_id, user_id, member_role) VALUES ($1, $2, 'LEADER')", [
        SEED_IDS.groups.alpha,
        SEED_IDS.users.ananya,
      ]),
    );
    expect(code).toBe('23505');
  });

  it('requires students to carry a student code', async () => {
    const code = await pgCode(
      pool.query(
        "INSERT INTO users (full_name, email, password_hash, role) VALUES ('No Code', 'nocode@joineazy.edu', 'x', 'STUDENT')",
      ),
    );
    expect(code).toBe('23514');
  });

  it('rejects non-https OneDrive links', async () => {
    const code = await pgCode(
      pool.query(
        "INSERT INTO assignments (title, description, onedrive_url, due_date, target_type, created_by) VALUES ('t', 'd', 'http://1drv.ms/x', now(), 'ALL', $1)",
        [SEED_IDS.users.prof],
      ),
    );
    expect(code).toBe('23514');
  });

  it('rejects group names that differ only by case', async () => {
    const code = await pgCode(
      pool.query('INSERT INTO groups (name, created_by) VALUES ($1, $2)', ['alpha builders', SEED_IDS.users.ananya]),
    );
    expect(code).toBe('23505');
  });

  it('keeps SUBMITTED rows consistent with their confirmation fields', async () => {
    const code = await pgCode(
      pool.query(
        "INSERT INTO submissions (assignment_id, group_id, status, acknowledged_by) VALUES ($1, $2, 'SUBMITTED', $3)",
        [SEED_IDS.assignments.reactUi, SEED_IDS.groups.alpha, SEED_IDS.users.aarav],
      ),
    );
    expect(code).toBe('23514');
  });
});
