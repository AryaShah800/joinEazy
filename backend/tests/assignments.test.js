import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { pool } from '../src/config/db.js';
import { SEED_IDS } from '../src/db/seed.js';
import { api, bearer, loginAs } from './helpers/api.js';
import { resetDatabase } from './helpers/db.js';

const { assignments: A, groups: G, users: U } = SEED_IDS;
const as = async (email) => bearer(await loginAs(email));
const prof = () => as('prof@joineazy.edu');

const validAssignment = {
  title: 'Distributed Systems Quiz Prep',
  description: 'Prepare a two-page summary of consensus algorithms.',
  onedriveUrl: 'https://1drv.ms/f/s!quiz-prep',
  dueDate: '2026-12-30T22:00:00+05:30',
  targetType: 'ALL',
};

const studentList = async (email) => (await api().get('/api/assignments').set(await as(email))).body;
const byId = (list, id) => list.assignments.find((a) => a.id === id);
const ack = async (email, id) => api().post(`/api/assignments/${id}/submission/acknowledge`).set(await as(email));
const confirm = async (email, id, body = {}) =>
  api().post(`/api/assignments/${id}/submission/confirm`).set(await as(email)).send(body);

beforeEach(() => resetDatabase());
afterAll(() => pool.end());

describe('professor assignment management', () => {
  it('creates an assignment and stores the due date as the same instant', async () => {
    const res = await api().post('/api/assignments').set(await prof()).send(validAssignment);
    expect(res.status).toBe(201);
    expect(res.body.assignment).toMatchObject({
      title: validAssignment.title,
      targetType: 'ALL',
      groupIds: [],
      dueDate: '2026-12-30T16:30:00.000Z',
    });
  });

  it('rejects a due date without a time-zone offset', async () => {
    const res = await api()
      .post('/api/assignments')
      .set(await prof())
      .send({ ...validAssignment, dueDate: '2026-12-30T22:00' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.dueDate).toBeDefined();
  });

  it('rejects a non-https OneDrive link', async () => {
    const res = await api()
      .post('/api/assignments')
      .set(await prof())
      .send({ ...validAssignment, onedriveUrl: 'http://1drv.ms/x' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.onedriveUrl).toBeDefined();
  });

  it('requires existing groups for SPECIFIC_GROUPS', async () => {
    const auth = await prof();
    const none = await api()
      .post('/api/assignments')
      .set(auth)
      .send({ ...validAssignment, targetType: 'SPECIFIC_GROUPS' });
    expect(none.status).toBe(400);
    const unknown = await api()
      .post('/api/assignments')
      .set(auth)
      .send({ ...validAssignment, targetType: 'SPECIFIC_GROUPS', groupIds: ['00000000-0000-4000-8000-000000000999'] });
    expect(unknown.status).toBe(400);
    expect(unknown.body.error.message).toBe('One or more selected groups do not exist.');
  });

  it('is professor-only', async () => {
    const res = await api().post('/api/assignments').set(await as('aarav@joineazy.edu')).send(validAssignment);
    expect(res.status).toBe(403);
  });

  it('lists every assignment with targeted and submitted group counts', async () => {
    const res = await api().get('/api/assignments').set(await prof());
    expect(res.status).toBe(200);
    const counts = Object.fromEntries(res.body.assignments.map((a) => [a.id, [a.targetedGroups, a.submittedGroups]]));
    expect(counts).toEqual({
      [A.schema]: [3, 2],
      [A.restApi]: [3, 1],
      [A.reactUi]: [2, 0],
      [A.designReport]: [3, 1],
    });
  });

  it('shows per-group status on the detail view', async () => {
    const res = await api().get(`/api/assignments/${A.schema}`).set(await prof());
    expect(res.status).toBe(200);
    const statuses = Object.fromEntries(res.body.groups.map((g) => [g.name, g.status]));
    expect(statuses).toEqual({ 'Alpha Builders': 'SUBMITTED', 'Cloud Nine': 'SUBMITTED', 'Data Forge': 'OVERDUE' });
    expect(res.body.groups.find((g) => g.name === 'Alpha Builders').confirmedBy).toMatchObject({
      fullName: 'Aarav Mehta',
    });
  });

  it('edits fields and retargets atomically', async () => {
    const auth = await prof();
    const res = await api()
      .patch(`/api/assignments/${A.designReport}`)
      .set(auth)
      .send({ title: 'System Design Report v2', targetType: 'SPECIFIC_GROUPS', groupIds: [G.dataForge] });
    expect(res.status).toBe(200);
    expect(res.body.assignment).toMatchObject({
      title: 'System Design Report v2',
      targetType: 'SPECIFIC_GROUPS',
      groupIds: [G.dataForge],
    });
    expect(byId(await studentList('aarav@joineazy.edu'), A.designReport)).toBeUndefined();
    expect(byId(await studentList('rohan@joineazy.edu'), A.designReport)).toBeDefined();
  });

  it('counts only currently targeted groups after retargeting', async () => {
    const auth = await prof();
    await api()
      .patch(`/api/assignments/${A.restApi}`)
      .set(auth)
      .send({ targetType: 'SPECIFIC_GROUPS', groupIds: [G.dataForge] });
    const list = await api().get('/api/assignments').set(auth);
    const restApi = list.body.assignments.find((a) => a.id === A.restApi);
    expect([restApi.targetedGroups, restApi.submittedGroups]).toEqual([1, 0]);
  });

  it('requires groupIds when switching to SPECIFIC_GROUPS', async () => {
    const res = await api()
      .patch(`/api/assignments/${A.restApi}`)
      .set(await prof())
      .send({ targetType: 'SPECIFIC_GROUPS' });
    expect(res.status).toBe(400);
  });

  it('deletes an assignment', async () => {
    const auth = await prof();
    expect((await api().delete(`/api/assignments/${A.reactUi}`).set(auth)).status).toBe(204);
    expect((await api().get(`/api/assignments/${A.reactUi}`).set(auth)).status).toBe(404);
  });
});

describe('student assignment view', () => {
  it('shows ALL assignments plus those targeting the student’s group', async () => {
    const aarav = await studentList('aarav@joineazy.edu');
    expect(aarav.group).toMatchObject({ id: G.alpha, name: 'Alpha Builders' });
    expect(Object.fromEntries(aarav.assignments.map((a) => [a.id, a.submission.status]))).toEqual({
      [A.schema]: 'SUBMITTED',
      [A.restApi]: 'SUBMITTED',
      [A.reactUi]: 'PENDING',
      [A.designReport]: 'PENDING',
    });
    const rohan = await studentList('rohan@joineazy.edu');
    expect(rohan.assignments.map((a) => a.id)).not.toContain(A.reactUi);
    expect(byId(rohan, A.schema).submission.status).toBe('OVERDUE');
  });

  it('shows an ungrouped student the ALL assignments but blocks confirming', async () => {
    const ananya = await studentList('ananya@joineazy.edu');
    expect(ananya.group).toBeNull();
    expect(ananya.assignments).toHaveLength(3);
    expect(ananya.assignments.every((a) => a.submission.status === 'NO_GROUP')).toBe(true);
    const res = await ack('ananya@joineazy.edu', A.restApi);
    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('Join or create a group before confirming a submission.');
  });
});

describe('two-step submission', () => {
  it('refuses confirmation before step one', async () => {
    const res = await confirm('aarav@joineazy.edu', A.reactUi);
    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('Confirm that your work is uploaded (step 1) before the final confirmation.');
  });

  it('records both steps, then treats a repeat confirmation as a no-op', async () => {
    const step1 = await ack('aarav@joineazy.edu', A.reactUi);
    expect(step1.status).toBe(200);
    expect(step1.body.submission).toMatchObject({ status: 'ACKNOWLEDGED', acknowledgedByMe: true });

    const step2 = await confirm('aarav@joineazy.edu', A.reactUi, { notes: 'Final build uploaded.' });
    expect(step2.status).toBe(200);
    expect(step2.body.submission).toMatchObject({
      status: 'SUBMITTED',
      isLate: false,
      notes: 'Final build uploaded.',
      confirmedBy: { id: U.aarav, fullName: 'Aarav Mehta' },
    });
    expect(new Date(step2.body.submission.confirmedAt) >= new Date(step2.body.submission.acknowledgedAt)).toBe(true);

    const repeat = await confirm('aarav@joineazy.edu', A.reactUi);
    expect(repeat.status).toBe(200);
    expect(repeat.body.submission.confirmedAt).toBe(step2.body.submission.confirmedAt);

    const diyaView = byId(await studentList('diya@joineazy.edu'), A.reactUi);
    expect(diyaView.submission.status).toBe('SUBMITTED');
  });

  it('requires the confirming student to have done step one personally', async () => {
    await ack('aarav@joineazy.edu', A.reactUi);
    expect((await confirm('diya@joineazy.edu', A.reactUi)).status).toBe(409);
    expect((await ack('diya@joineazy.edu', A.reactUi)).status).toBe(200);
    expect((await confirm('diya@joineazy.edu', A.reactUi)).body.submission.confirmedBy.id).toBe(U.diya);
  });

  it('refuses step one on an assignment already submitted', async () => {
    const res = await ack('aarav@joineazy.edu', A.schema);
    expect(res.status).toBe(409);
  });

  it('hides assignments that do not target the student’s group', async () => {
    expect((await ack('rohan@joineazy.edu', A.reactUi)).status).toBe(404);
    expect((await ack('rohan@joineazy.edu', '00000000-0000-4000-8000-000000000999')).status).toBe(404);
  });

  it('allows a late submission and flags it', async () => {
    await ack('rohan@joineazy.edu', A.schema);
    const res = await confirm('rohan@joineazy.edu', A.schema);
    expect(res.body.submission).toMatchObject({ status: 'SUBMITTED', isLate: true });
  });

  it('is student-only', async () => {
    expect((await ack('prof@joineazy.edu', A.reactUi)).status).toBe(403);
  });
});
