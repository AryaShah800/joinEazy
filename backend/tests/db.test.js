import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { pool } from '../src/config/db.js';
import { migrate } from '../src/db/migrate.js';
import { seed, SEED_IDS } from '../src/db/seed.js';
import { count, resetDatabase } from './helpers/db.js';

const { users: U, courses: C, groups: G, assignments: A } = SEED_IDS;
const TABLES = ['users', 'courses', 'enrollments', 'groups', 'group_members', 'assignments', 'assignment_groups', 'submissions'];
const pgError = (promise) => promise.then(() => null, (err) => err.constraint ?? err.code);
const addMember = (groupId, courseId, userId, role = 'MEMBER') =>
  pool.query('INSERT INTO group_members (group_id, course_id, user_id, member_role) VALUES ($1, $2, $3, $4)', [
    groupId, courseId, userId, role,
  ]);

afterAll(() => pool.end());

describe('migrations and seed', () => {
  beforeAll(() => resetDatabase());

  it('seeds the canonical demo data', async () => {
    expect(await count("users WHERE role = 'ADMIN'")).toBe(2);
    expect(await count("users WHERE role = 'STUDENT'")).toBe(6);
    expect(await count('courses')).toBe(4);
    expect(await count('groups')).toBe(6);
    expect(await count("assignments WHERE submission_type = 'INDIVIDUAL'")).toBe(4);
    expect(await count("assignments WHERE submission_type = 'GROUP'")).toBe(7);
  });

  it('seeds group submissions signed only by the group’s leader', async () => {
    const { rows } = await pool.query(`
      SELECT s.id FROM submissions s
      LEFT JOIN group_members gm ON gm.group_id = s.group_id AND gm.user_id = s.acknowledged_by AND gm.member_role = 'LEADER'
      WHERE s.group_id IS NOT NULL AND gm.user_id IS NULL`);
    expect(rows).toEqual([]);
  });

  it('is idempotent when migrate and seed run again', async () => {
    const before = await Promise.all(TABLES.map(count));
    await migrate({ silent: true });
    await seed({ silent: true });
    expect(await Promise.all(TABLES.map(count))).toEqual(before);
  });

  it('allows one group per student per course, and more across courses', async () => {
    expect(await count(`group_members WHERE user_id = '${U.aarav}'`)).toBe(3);
    expect(await pgError(addMember(G.cloudNine, C.fullStack, U.aarav))).toBe('group_members_one_group_per_course');
  });

  it('allows only one leader per group', async () => {
    expect(await pgError(addMember(G.alpha, C.fullStack, U.ananya, 'LEADER'))).toBe('group_members_one_leader');
  });

  it('refuses group members who are not enrolled, or a mismatched course', async () => {
    expect(await pgError(addMember(G.queryCrew, C.databases, U.ananya))).toBe('group_members_enrolled_fkey');
    expect(await pgError(addMember(G.queryCrew, C.fullStack, U.ananya))).toBe('group_members_group_fkey');
  });

  it('refuses to target a group from another course', async () => {
    const insert = pool.query('INSERT INTO assignment_groups (assignment_id, group_id, course_id) VALUES ($1, $2, $3)', [
      A.reactUi, G.queryCrew, C.fullStack,
    ]);
    expect(await pgError(insert)).toBe('assignment_groups_group_fkey');
  });

  it('requires a submission to belong to exactly one group or student', async () => {
    const insert = (group, student) =>
      pool.query(
        "INSERT INTO submissions (assignment_id, group_id, student_id, status, acknowledged_by) VALUES ($1, $2, $3, 'ACKNOWLEDGED', $4)",
        [A.reactUi, group, student, U.aarav],
      );
    expect(await pgError(insert(null, null))).toBe('submissions_one_owner');
    expect(await pgError(insert(G.alpha, U.aarav))).toBe('submissions_one_owner');
    expect(await pgError(insert(null, U.diya))).toBe('submissions_individual_is_personal');
  });

  it('requires students to carry a student code', async () => {
    const insert = pool.query(
      "INSERT INTO users (full_name, email, password_hash, role) VALUES ('No Code', 'nocode@joineazy.edu', 'x', 'STUDENT')",
    );
    expect(await pgError(insert)).toBe('students_have_code');
  });

  it('rejects non-https links, and individual work aimed at specific groups', async () => {
    const insert = (url, type, target) =>
      pool.query(
        `INSERT INTO assignments (course_id, title, description, onedrive_url, due_date, submission_type, target_type, created_by)
         VALUES ($1, 't', 'd', $2, now(), $3, $4, $5)`,
        [C.fullStack, url, type, target, U.prof],
      );
    expect(await pgError(insert('http://1drv.ms/x', 'GROUP', 'ALL'))).toBe('assignments_onedrive_url_check');
    expect(await pgError(insert('https://1drv.ms/x', 'INDIVIDUAL', 'SPECIFIC_GROUPS'))).toBe('assignments_individual_targets_all');
  });

  it('keeps group names unique within a course only, ignoring case', async () => {
    const insert = (course) =>
      pool.query('INSERT INTO groups (course_id, name, created_by) VALUES ($1, $2, $3)', [course, 'alpha builders', U.meera]);
    expect(await pgError(insert(C.fullStack))).toBe('groups_name_ci_key');
    expect(await pgError(insert(C.writing))).toBeNull();
  });

  it('keeps SUBMITTED rows consistent with their confirmation fields', async () => {
    const insert = pool.query(
      "INSERT INTO submissions (assignment_id, group_id, status, acknowledged_by) VALUES ($1, $2, 'SUBMITTED', $3)",
      [A.reactUi, G.alpha, U.aarav],
    );
    expect(await pgError(insert)).toBe('submissions_confirmation_consistent');
  });

  it('refreshes only the demo deadlines when asked', async () => {
    const mine = await pool.query(
      `INSERT INTO assignments (course_id, title, description, onedrive_url, due_date, submission_type, target_type, created_by)
       VALUES ($1, 'Real work', 'd', 'https://1drv.ms/x', '2026-01-01', 'GROUP', 'ALL', $2) RETURNING id, due_date`,
      [C.fullStack, U.prof],
    );
    await pool.query("UPDATE assignments SET due_date = '2026-01-01' WHERE id = $1", [A.restApi]);
    await seed({ refreshDates: true, silent: true });
    const { rows } = await pool.query('SELECT id, due_date FROM assignments WHERE id = ANY($1::uuid[])', [[A.restApi, mine.rows[0].id]]);
    const due = Object.fromEntries(rows.map((r) => [r.id, r.due_date]));
    expect(due[A.restApi].getTime()).toBeGreaterThan(Date.now());
    expect(due[mine.rows[0].id]).toEqual(mine.rows[0].due_date);
  });
});

describe('upgrading a Round 1 database', () => {
  const EXTRA = '11111111-1111-4111-8111-111111111111';

  beforeAll(async () => {
    await resetDatabase({ withSeed: false, upTo: '002_google_sign_in.sql' });
    await pool.query(`
      INSERT INTO users (id, full_name, email, password_hash, role) VALUES ('${U.prof}', 'Dr. Priya Nair', 'prof@joineazy.edu', 'x', 'ADMIN');
      INSERT INTO users (id, full_name, email, student_code, password_hash, role) VALUES
        ('${U.aarav}', 'Aarav Mehta', 'aarav@joineazy.edu', 'ST-101', 'x', 'STUDENT'),
        ('${U.diya}', 'Diya Sharma', 'diya@joineazy.edu', 'ST-102', 'x', 'STUDENT'),
        ('${EXTRA}', 'Real Person', 'real@example.com', 'R-1', 'x', 'STUDENT');
      INSERT INTO groups (id, name, created_by) VALUES ('${G.alpha}', 'Alpha Builders', '${U.aarav}');
      INSERT INTO group_members (group_id, user_id, member_role) VALUES
        ('${G.alpha}', '${U.aarav}', 'LEADER'), ('${G.alpha}', '${U.diya}', 'MEMBER');
      INSERT INTO assignments (id, title, description, onedrive_url, due_date, target_type, created_by, updated_at) VALUES
        ('${A.schema}', 'Schema', 'd', 'https://1drv.ms/a', now(), 'ALL', '${U.prof}', '2026-12-01'),
        ('${A.reactUi}', 'UI', 'd', 'https://1drv.ms/b', now(), 'SPECIFIC_GROUPS', '${U.prof}', '2026-12-01');
      INSERT INTO assignment_groups (assignment_id, group_id) VALUES ('${A.reactUi}', '${G.alpha}');
      INSERT INTO submissions (assignment_id, group_id, status, acknowledged_by, confirmed_by, confirmed_at)
        VALUES ('${A.schema}', '${G.alpha}', 'SUBMITTED', '${U.diya}', '${U.diya}', now());`);
    await migrate({ silent: true });
  });

  it('moves everything into one course without losing a row', async () => {
    expect(await count(`courses WHERE id = '${C.fullStack}' AND professor_id = '${U.prof}'`)).toBe(1);
    expect(await count('enrollments')).toBe(3);
    expect(await count(`groups WHERE course_id = '${C.fullStack}'`)).toBe(1);
    expect(await count(`group_members WHERE course_id = '${C.fullStack}'`)).toBe(2);
    expect(await count(`assignments WHERE course_id = '${C.fullStack}' AND submission_type = 'GROUP'`)).toBe(2);
    expect(await count("assignments WHERE updated_at = '2026-12-01'")).toBe(2);
    expect(await count(`assignment_groups WHERE course_id = '${C.fullStack}'`)).toBe(1);
    expect(await count(`submissions WHERE group_id = '${G.alpha}' AND acknowledged_by = '${U.diya}'`)).toBe(1);
  });

  it('keeps existing members’ credit for work confirmed before the join date was checked', async () => {
    expect(await count('group_members gm JOIN submissions s ON s.group_id = gm.group_id WHERE gm.joined_at > s.confirmed_at')).toBe(0);
  });

  it('accepts the demo seed on top and keeps real accounts', async () => {
    await seed({ silent: true });
    expect(await count('courses')).toBe(4);
    expect(await count(`users WHERE id = '${EXTRA}'`)).toBe(1);
  });
});
