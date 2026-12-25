import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { pool } from '../src/config/db.js';
import { SEED_IDS } from '../src/db/seed.js';
import { api, bearer, loginAs } from './helpers/api.js';
import { resetDatabase } from './helpers/db.js';

const { courses: C, assignments: A, groups: G, users: U } = SEED_IDS;
const as = async (email) => bearer(await loginAs(email));
const get = async (email, path = '') => api().get(`/api/courses${path}`).set(await as(email));
const cellFor = (row, assignmentId) => row.statuses.find((s) => s.assignmentId === assignmentId);

beforeEach(() => resetDatabase());
afterAll(() => pool.end());

describe('student dashboard', () => {
  it('lists enrolled courses with progress and group role, and the rest as available', async () => {
    const { body } = await get('aarav@joineazy.edu');
    expect(body.courses.map((c) => [c.code, c.group?.memberRole])).toEqual([
      ['CS301', 'LEADER'],
      ['CS340', 'MEMBER'],
      ['DS210', 'LEADER'],
    ]);
    expect(body.available.map((c) => c.code)).toEqual(['HU105']);
    const cs301 = body.courses[0];
    expect(cs301).toMatchObject({ studentCount: 6, professor: { fullName: 'Dr. Priya Nair' } });
    expect(cs301.totals).toEqual({ assigned: 5, submitted: 2, acknowledged: 0, pending: 3, overdue: 0, late: 0, percent: 40 });
    expect(cs301.assignments).toHaveLength(5);
  });

  it('starts empty for a new student, who can then enrol', async () => {
    const reg = await api()
      .post('/api/auth/register')
      .send({ fullName: 'New Student', email: 'new@joineazy.edu', studentCode: 'ST-900', password: 'Secure@123' });
    const auth = bearer(reg.body.token);
    const before = await api().get('/api/courses').set(auth);
    expect(before.body.courses).toEqual([]);
    expect(before.body.available).toHaveLength(4);
    expect((await api().get(`/api/courses/${C.databases}`).set(auth)).status).toBe(403);

    expect((await api().post(`/api/courses/${C.databases}/enroll`).set(auth)).body.course.studentCount).toBe(6);
    // Enrolling twice is harmless.
    expect((await api().post(`/api/courses/${C.databases}/enroll`).set(auth)).body.course.studentCount).toBe(6);

    const course = (await api().get(`/api/courses/${C.databases}`).set(auth)).body;
    expect(course.group).toBeNull();
    const status = Object.fromEntries(course.assignments.map((a) => [a.id, a.submission.status]));
    expect(status).toEqual({ [A.normalization]: 'PENDING', [A.queryLab]: 'NO_GROUP', [A.indexReport]: 'NO_GROUP' });
  });

  it('answers 404 for enrolling in a missing course and 403 for a professor', async () => {
    const missing = '/api/courses/00000000-0000-4000-8000-000000000999/enroll';
    expect((await api().post(missing).set(await as('aarav@joineazy.edu'))).status).toBe(404);
    expect((await api().post(`/api/courses/${C.writing}/enroll`).set(await as('prof@joineazy.edu'))).status).toBe(403);
  });
});

describe('professor dashboard', () => {
  it('shows only the courses they teach, with student count and submission statuses', async () => {
    const { body } = await get('prof@joineazy.edu');
    expect(body.studentCount).toBe(6);
    expect(body.courses.map((c) => c.code)).toEqual(['CS301', 'CS340']);
    // CS301 owes 11 group submissions plus 6 individual ones.
    expect(body.courses[0]).toMatchObject({
      studentCount: 6, groupCount: 3, assignmentCount: 5, expected: 17, submitted: 5, completionRate: 29,
      statusBreakdown: { submitted: 5, acknowledged: 2, pending: 9, overdue: 1 },
    });
    expect(body.courses[1]).toMatchObject({
      studentCount: 5, expected: 9, submitted: 3,
      statusBreakdown: { submitted: 3, acknowledged: 2, pending: 3, overdue: 1 },
    });
    expect((await get('prof.menon@joineazy.edu')).body.courses.map((c) => c.code)).toEqual(['DS210', 'HU105']);
  });

  it('creates a course with a unique code', async () => {
    const auth = await as('prof@joineazy.edu');
    const send = (body) => api().post('/api/courses').set(auth).send(body);
    const res = await send({ code: 'cs-450', title: 'Distributed Systems' });
    expect(res.status).toBe(201);
    expect(res.body.course).toMatchObject({ code: 'CS-450', studentCount: 0, professor: { id: U.prof } });
    const listed = (await get('prof@joineazy.edu')).body.courses.find((c) => c.code === 'CS-450');
    expect(listed).toMatchObject({ expected: 0, completionRate: 0 });
    expect((await send({ code: 'CS301', title: 'Duplicate' })).body.error.message).toBe('A course with this code already exists.');
    expect((await send({ code: 'x', title: '' })).body.error.details).toHaveProperty('code');
    const student = await api().post('/api/courses').set(await as('aarav@joineazy.edu')).send({ code: 'HACK1', title: 'Nope' });
    expect(student.status).toBe(403);
  });
});

describe('course overview for the professor', () => {
  const overview = async (id = C.fullStack) => (await get('prof@joineazy.edu', `/${id}`)).body;

  it('summarises KPIs and completion per assignment', async () => {
    const body = await overview();
    expect(body.kpis).toEqual({
      assignments: 5, groups: 3, students: 6, ungroupedStudents: 1, expected: 17, submitted: 5, completionRate: 29,
    });
    expect(Object.fromEntries(body.assignments.map((a) => [a.id, [a.submitted, a.targeted]]))).toEqual({
      [A.schema]: [2, 3], [A.restApi]: [1, 3], [A.gitReflection]: [1, 6], [A.reactUi]: [0, 2], [A.designReport]: [1, 3],
    });
  });

  it('builds the group matrix from group work only', async () => {
    const { groupMatrix } = await overview();
    const row = (id) => groupMatrix.find((g) => g.groupId === id);
    expect(row(G.alpha)).toMatchObject({ submitted: 2, targeted: 4, rate: 50 });
    expect(cellFor(row(G.alpha), A.gitReflection)).toBeUndefined();
    expect(cellFor(row(G.cloudNine), A.schema)).toMatchObject({ status: 'SUBMITTED', isLate: true, confirmedBy: { id: U.kabir } });
    expect(cellFor(row(G.dataForge), A.reactUi).status).toBe('NOT_ASSIGNED');
    expect(cellFor(row(G.dataForge), A.schema).status).toBe('OVERDUE');
  });

  it('builds the student matrix from group and individual work', async () => {
    const { studentMatrix } = await overview();
    const row = (id) => studentMatrix.find((s) => s.userId === id);
    expect(studentMatrix).toHaveLength(6);
    // Diya didn't sign, but her leader's sign-off counts for her.
    expect(cellFor(row(U.diya), A.restApi)).toMatchObject({ status: 'SUBMITTED', confirmedBy: { id: U.aarav } });
    expect(cellFor(row(U.diya), A.gitReflection).status).toBe('SUBMITTED');
    expect(cellFor(row(U.aarav), A.gitReflection).status).toBe('PENDING');
    expect(cellFor(row(U.ananya), A.schema).status).toBe('NO_GROUP');
    expect(cellFor(row(U.ananya), A.reactUi).status).toBe('NOT_ASSIGNED');
    expect(cellFor(row(U.ananya), A.gitReflection).status).toBe('PENDING');
  });

  it('hides other professors’ courses and requires a token', async () => {
    expect((await get('prof@joineazy.edu', `/${C.dataViz}`)).status).toBe(404);
    expect((await api().get('/api/courses')).status).toBe(401);
    expect((await get('prof@joineazy.edu', '/not-a-uuid')).status).toBe(400);
  });
});
