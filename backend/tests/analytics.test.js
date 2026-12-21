import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { pool } from '../src/config/db.js';
import { SEED_IDS } from '../src/db/seed.js';
import { api, bearer, loginAs } from './helpers/api.js';
import { resetDatabase } from './helpers/db.js';

const { assignments: A, groups: G, users: U } = SEED_IDS;
const as = async (email) => bearer(await loginAs(email));
const overview = async () => (await api().get('/api/analytics/admin-overview').set(await as('prof@joineazy.edu'))).body;
const progress = async (email) =>
  (await api().get('/api/analytics/student-progress').set(await as(email))).body;
const statusFor = (row, assignmentId) => row.statuses.find((s) => s.assignmentId === assignmentId);

beforeEach(() => resetDatabase());
afterAll(() => pool.end());

describe('GET /api/analytics/admin-overview', () => {
  it('summarises KPIs and the status breakdown from the seed', async () => {
    const body = await overview();
    expect(body.kpis).toEqual({
      assignments: 4,
      groups: 3,
      students: 6,
      ungroupedStudents: 1,
      targetedPairs: 11,
      submittedPairs: 4,
      completionRate: 36,
    });
    expect(body.statusBreakdown).toEqual({ submitted: 4, acknowledged: 1, pending: 5, overdue: 1 });
  });

  it('reports completion per assignment', async () => {
    const body = await overview();
    const rows = Object.fromEntries(body.completionByAssignment.map((r) => [r.assignmentId, [r.submitted, r.targeted]]));
    expect(rows).toEqual({
      [A.schema]: [2, 3],
      [A.restApi]: [1, 3],
      [A.reactUi]: [0, 2],
      [A.designReport]: [1, 3],
    });
    expect(body.completionByAssignment.find((r) => r.assignmentId === A.schema).rate).toBe(67);
  });

  it('builds the group-wise matrix with confirmer, late flag and untargeted cells', async () => {
    const body = await overview();
    const alpha = body.groupMatrix.find((g) => g.groupId === G.alpha);
    expect([alpha.submitted, alpha.targeted]).toEqual([2, 4]);
    expect(statusFor(alpha, A.schema)).toMatchObject({ status: 'SUBMITTED', isLate: false, confirmedBy: { id: U.aarav } });
    const cloud = body.groupMatrix.find((g) => g.groupId === G.cloudNine);
    expect(statusFor(cloud, A.schema)).toMatchObject({ status: 'SUBMITTED', isLate: true });
    expect(statusFor(cloud, A.restApi).status).toBe('ACKNOWLEDGED');
    const dataForge = body.groupMatrix.find((g) => g.groupId === G.dataForge);
    expect(statusFor(dataForge, A.reactUi).status).toBe('NOT_ASSIGNED');
    expect(statusFor(dataForge, A.schema).status).toBe('OVERDUE');
  });

  it('builds the student-wise matrix, including ungrouped students', async () => {
    const body = await overview();
    expect(body.studentMatrix).toHaveLength(6);
    const diya = body.studentMatrix.find((s) => s.userId === U.diya);
    expect(diya.group).toEqual({ id: G.alpha, name: 'Alpha Builders' });
    expect(statusFor(diya, A.restApi)).toMatchObject({ status: 'SUBMITTED', confirmedBy: { id: U.diya } });
    const ananya = body.studentMatrix.find((s) => s.userId === U.ananya);
    expect(ananya.group).toBeNull();
    expect(statusFor(ananya, A.schema).status).toBe('NO_GROUP');
    expect(statusFor(ananya, A.reactUi).status).toBe('NOT_ASSIGNED');
  });

  it('updates after a new confirmation', async () => {
    const aarav = await as('aarav@joineazy.edu');
    await api().post(`/api/assignments/${A.reactUi}/submission/acknowledge`).set(aarav);
    await api().post(`/api/assignments/${A.reactUi}/submission/confirm`).set(aarav).send({});
    const body = await overview();
    expect(body.kpis.submittedPairs).toBe(5);
    expect(body.completionByAssignment.find((r) => r.assignmentId === A.reactUi)).toMatchObject({
      submitted: 1,
      targeted: 2,
      rate: 50,
    });
  });

  it('is professor-only', async () => {
    const res = await api().get('/api/analytics/admin-overview').set(await as('aarav@joineazy.edu'));
    expect(res.status).toBe(403);
  });
});

describe('GET /api/analytics/student-progress', () => {
  it('summarises the student’s group progress', async () => {
    const body = await progress('aarav@joineazy.edu');
    expect(body.group).toMatchObject({ id: G.alpha, name: 'Alpha Builders' });
    expect(body.group.members).toHaveLength(2);
    expect(body.totals).toEqual({
      assigned: 4,
      submitted: 2,
      acknowledged: 0,
      pending: 2,
      overdue: 0,
      late: 0,
      percent: 50,
    });
    expect(body.assignments).toHaveLength(4);
  });

  it('reports zero progress and no group for an ungrouped student', async () => {
    const body = await progress('ananya@joineazy.edu');
    expect(body.group).toBeNull();
    expect(body.totals).toMatchObject({ assigned: 3, submitted: 0, percent: 0 });
  });

  it('is student-only', async () => {
    const res = await api().get('/api/analytics/student-progress').set(await as('prof@joineazy.edu'));
    expect(res.status).toBe(403);
  });
});
