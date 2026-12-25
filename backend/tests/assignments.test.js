import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { pool } from '../src/config/db.js';
import { SEED_IDS } from '../src/db/seed.js';
import { api, bearer, loginAs } from './helpers/api.js';
import { resetDatabase } from './helpers/db.js';

const { assignments: A, courses: C, groups: G, users: U } = SEED_IDS;
const MISSING = '00000000-0000-4000-8000-000000000999';
const as = async (email) => bearer(await loginAs(email));
const prof = () => as('prof@joineazy.edu');

const validAssignment = {
  courseId: C.fullStack,
  submissionType: 'GROUP',
  title: 'Distributed Systems Quiz Prep',
  description: 'Prepare a two-page summary of consensus algorithms.',
  onedriveUrl: 'https://1drv.ms/f/s!quiz-prep',
  dueDate: '2090-12-30T22:00:00+05:30',
  targetType: 'ALL',
};

const post = async (body, auth) => api().post('/api/assignments').set(auth ?? (await prof())).send({ ...validAssignment, ...body });
const patch = async (id, body) => api().patch(`/api/assignments/${id}`).set(await prof()).send(body);
const open = async (email, id, query = '') => api().get(`/api/assignments/${id}${query}`).set(await as(email));
const visible = async (email, courseId = C.fullStack) =>
  (await api().get(`/api/courses/${courseId}`).set(await as(email))).body.assignments.map((a) => a.id);
const ack = async (email, id) => api().post(`/api/assignments/${id}/submission/acknowledge`).set(await as(email));
const confirm = async (email, id, body = {}) =>
  api().post(`/api/assignments/${id}/submission/confirm`).set(await as(email)).send(body);

beforeEach(() => resetDatabase());
afterAll(() => pool.end());

describe('professor assignment management', () => {
  it('creates an assignment and stores the due date as the same instant', async () => {
    const res = await post();
    expect(res.status).toBe(201);
    expect(res.body.assignment).toMatchObject({
      courseId: C.fullStack, submissionType: 'GROUP', title: validAssignment.title, targetType: 'ALL', groupIds: [],
      dueDate: '2090-12-30T16:30:00.000Z',
    });
  });

  it('validates the due date, link, type and course', async () => {
    const detail = async (body) => (await post(body)).body.error.details;
    expect(await detail({ dueDate: '2026-12-30T22:00' })).toHaveProperty('dueDate');
    expect(await detail({ dueDate: '2020-01-01T00:00:00Z' })).toEqual({ dueDate: ['Pick a date and time in the future.'] });
    expect(await detail({ onedriveUrl: 'http://1drv.ms/x' })).toHaveProperty('onedriveUrl');
    expect(await detail({ submissionType: 'PAIR' })).toHaveProperty('submissionType');
    expect(await detail({ courseId: undefined })).toHaveProperty('courseId');
  });

  it('accepts only OneDrive and SharePoint links', async () => {
    for (const onedriveUrl of ['https://onedrive.live.com/?id=1', 'https://uni-my.sharepoint.com/:f:/g/x']) {
      expect((await post({ onedriveUrl })).status).toBe(201);
    }
    for (const onedriveUrl of ['https://example.com/1drv.ms', 'https://1drv.ms.example.com/x', 'https://1drv.ms@example.com/x']) {
      expect((await post({ onedriveUrl })).body.error.details).toHaveProperty('onedriveUrl');
    }
  });

  it('lets an overdue assignment be edited, but not moved to another past date or a non-OneDrive link', async () => {
    const { dueDate, onedriveUrl } = (await open('prof@joineazy.edu', A.schema)).body.assignment;
    expect((await patch(A.schema, { title: 'Schema v2', dueDate, onedriveUrl })).status).toBe(200);
    expect((await patch(A.schema, { dueDate: '2020-01-01T00:00:00Z' })).body.error.details).toHaveProperty('dueDate');
    expect((await patch(A.schema, { onedriveUrl: 'https://example.com/x' })).body.error.details).toHaveProperty('onedriveUrl');
  });

  it('answers unusable text, dates and links with 400', async () => {
    expect((await post({ title: 'Null \u0000 title' })).status).toBe(400);
    expect((await post({ title: '\u200b\u200b\u200b' })).body.error.details).toHaveProperty('title');
    expect((await post({ dueDate: '0000-01-01T00:00:00Z' })).status).toBe(400);
    expect((await patch(A.schema, { dueDate: '0000-01-01T00:00:00Z' })).status).toBe(400);
    const long = await post({ onedriveUrl: `https://1drv.ms/${'x'.repeat(5000)}` });
    expect(long.body.error.details).toEqual({ onedriveUrl: ['Use at most 2048 characters.'] });
  });

  it('never marks finished work late because the deadline moved', async () => {
    const lateFlags = async () => (await open('prof@joineazy.edu', A.restApi)).body.submissions.map((s) => s.isLate);
    expect((await patch(A.restApi, { dueDate: new Date(Date.now() - 48 * 3600_000).toISOString() })).status).toBe(400);
    expect((await patch(A.restApi, { dueDate: new Date(Date.now() + 60_000).toISOString() })).status).toBe(200);
    expect(await lateFlags()).toEqual([false, false, false]);
  });

  it('explains limits in plain words', async () => {
    const { details } = (await post({ title: 'x'.repeat(121), description: undefined })).body.error;
    expect(details).toEqual({ title: ['Use at most 120 characters.'], description: ['This field is required.'] });
  });

  it('accepts only groups from the same course for SPECIFIC_GROUPS', async () => {
    expect((await post({ targetType: 'SPECIFIC_GROUPS' })).status).toBe(400);
    for (const groupId of [MISSING, G.queryCrew]) {
      const res = await post({ targetType: 'SPECIFIC_GROUPS', groupIds: [groupId] });
      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('One or more selected groups are not in this course.');
    }
  });

  it('gives individual work to every enrolled student, never to chosen groups', async () => {
    const res = await post({ submissionType: 'INDIVIDUAL' });
    expect(res.status).toBe(201);
    const detail = await open('prof@joineazy.edu', res.body.assignment.id);
    expect(detail.body.submissions).toHaveLength(6);
    expect((await post({ submissionType: 'INDIVIDUAL', targetType: 'SPECIFIC_GROUPS', groupIds: [G.alpha] })).status).toBe(400);
  });

  it('is limited to the professor who teaches the course', async () => {
    expect((await post({}, await as('aarav@joineazy.edu'))).status).toBe(403);
    const other = await as('prof.menon@joineazy.edu');
    const url = `/api/assignments/${A.schema}`;
    expect((await post({}, other)).status).toBe(404);
    expect((await api().get(url).set(other)).status).toBe(404);
    expect((await api().patch(url).set(other).send({ title: 'Hijacked' })).status).toBe(404);
    expect((await api().delete(url).set(other)).status).toBe(404);
    expect((await open('prof@joineazy.edu', A.schema)).body.assignment.title).toBe('Relational Schema Design');
  });

  it('shows who submitted and filters by status', async () => {
    const all = (await open('prof@joineazy.edu', A.schema)).body;
    expect(all.counts).toEqual({ SUBMITTED: 2, ACKNOWLEDGED: 0, PENDING: 0, OVERDUE: 1 });
    expect(all.course.code).toBe('CS301');
    expect(all.submissions.find((s) => s.ownerId === G.alpha)).toMatchObject({
      ownerType: 'GROUP', ownerName: 'Alpha Builders', status: 'SUBMITTED', confirmedBy: { fullName: 'Aarav Mehta' },
    });
    expect(all.submissions.find((s) => s.ownerId === G.alpha).members.map((m) => m.memberRole)).toEqual(['LEADER', 'MEMBER']);

    const overdue = (await open('prof@joineazy.edu', A.schema, '?status=OVERDUE')).body;
    expect(overdue.submissions.map((s) => s.ownerName)).toEqual(['Data Forge']);
    expect(overdue.counts).toEqual(all.counts);
    expect((await open('prof@joineazy.edu', A.schema, '?status=LOST')).status).toBe(400);
  });

  it('lists each student for individual work', async () => {
    const { submissions } = (await open('prof@joineazy.edu', A.gitReflection)).body;
    const status = Object.fromEntries(submissions.map((s) => [s.studentCode, s.status]));
    expect(status).toEqual({
      'ST-101': 'PENDING', 'ST-102': 'SUBMITTED', 'ST-103': 'ACKNOWLEDGED',
      'ST-104': 'PENDING', 'ST-105': 'PENDING', 'ST-106': 'PENDING',
    });
  });

  it('edits fields and retargets atomically', async () => {
    const res = await patch(A.designReport, { title: 'Report v2', targetType: 'SPECIFIC_GROUPS', groupIds: [G.dataForge] });
    expect(res.status).toBe(200);
    expect(res.body.assignment).toMatchObject({ title: 'Report v2', targetType: 'SPECIFIC_GROUPS', groupIds: [G.dataForge] });
    expect(await visible('aarav@joineazy.edu')).not.toContain(A.designReport);
    expect(await visible('rohan@joineazy.edu')).toContain(A.designReport);
    expect((await patch(A.restApi, { targetType: 'SPECIFIC_GROUPS' })).status).toBe(400);
  });

  it('counts only currently targeted groups after retargeting', async () => {
    await patch(A.restApi, { targetType: 'SPECIFIC_GROUPS', groupIds: [G.dataForge] });
    expect((await open('prof@joineazy.edu', A.restApi)).body.counts).toEqual({ SUBMITTED: 0, ACKNOWLEDGED: 0, PENDING: 1, OVERDUE: 0 });
  });

  it('changes the submission type only before anyone submits', async () => {
    const locked = await patch(A.restApi, { submissionType: 'INDIVIDUAL' });
    expect(locked.status).toBe(409);
    // reactUi targets specific groups and has no submissions; the switch clears its targets.
    const switched = await patch(A.reactUi, { submissionType: 'INDIVIDUAL' });
    expect(switched.body.assignment).toMatchObject({ submissionType: 'INDIVIDUAL', targetType: 'ALL', groupIds: [] });
    expect((await patch(A.reactUi, { targetType: 'SPECIFIC_GROUPS', groupIds: [G.alpha] })).status).toBe(400);
    const back = await patch(A.reactUi, { submissionType: 'GROUP', targetType: 'SPECIFIC_GROUPS', groupIds: [G.alpha] });
    expect(back.body.assignment).toMatchObject({ submissionType: 'GROUP', groupIds: [G.alpha] });
  });

  it('deletes an assignment', async () => {
    expect((await api().delete(`/api/assignments/${A.restApi}`).set(await prof())).status).toBe(204);
    expect((await open('prof@joineazy.edu', A.restApi)).status).toBe(404);
  });
});

describe('student assignment page', () => {
  it('shows the details, course, group and submission state', async () => {
    const { body } = await open('aarav@joineazy.edu', A.reactUi);
    expect(body.course.code).toBe('CS301');
    expect(body.group.name).toBe('Alpha Builders');
    expect(body.assignment).toMatchObject({ submissionType: 'GROUP', submission: { status: 'PENDING', canSubmit: true } });
    expect((await open('diya@joineazy.edu', A.reactUi)).body.assignment.submission.canSubmit).toBe(false);
  });

  it('hides work from other groups, other courses and missing ids', async () => {
    for (const [email, id] of [
      ['rohan@joineazy.edu', A.reactUi],
      ['ananya@joineazy.edu', A.normalization],
      ['aarav@joineazy.edu', MISSING],
    ]) {
      expect((await open(email, id)).status).toBe(404);
      expect((await ack(email, id)).status).toBe(404);
    }
  });

  it('shows an ungrouped student group work but blocks confirming it', async () => {
    const { body } = await open('ananya@joineazy.edu', A.restApi);
    expect(body.assignment.submission).toMatchObject({ status: 'NO_GROUP', canSubmit: false });
    const res = await ack('ananya@joineazy.edu', A.restApi);
    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('Join or create a group before confirming a submission.');
  });
});

describe('group submission', () => {
  it('records both steps by the leader and shows the result to every member', async () => {
    expect((await confirm('aarav@joineazy.edu', A.reactUi)).body.error.message).toMatch(/step 1/);

    const step1 = await ack('aarav@joineazy.edu', A.reactUi);
    expect(step1.body.submission).toMatchObject({ status: 'ACKNOWLEDGED', acknowledgedByMe: true });
    expect((await open('diya@joineazy.edu', A.reactUi)).body.assignment.submission).toMatchObject({
      status: 'ACKNOWLEDGED', acknowledgedByMe: false, acknowledgedBy: { id: U.aarav },
    });

    const step2 = await confirm('aarav@joineazy.edu', A.reactUi, { notes: 'Final build uploaded.' });
    expect(step2.body.submission).toMatchObject({
      status: 'SUBMITTED', isLate: false, notes: 'Final build uploaded.', confirmedBy: { id: U.aarav },
    });
    const repeat = await confirm('aarav@joineazy.edu', A.reactUi);
    expect(repeat.status).toBe(200);
    expect(repeat.body.submission.confirmedAt).toBe(step2.body.submission.confirmedAt);

    expect((await open('diya@joineazy.edu', A.reactUi)).body.assignment.submission.status).toBe('SUBMITTED');
    expect((await ack('aarav@joineazy.edu', A.reactUi)).status).toBe(409);
  });

  it('refuses both steps from a member who isn’t the leader', async () => {
    const step1 = await ack('diya@joineazy.edu', A.reactUi);
    expect(step1.status).toBe(403);
    expect(step1.body.error.message).toBe('Only your group leader can confirm this submission.');
    await ack('aarav@joineazy.edu', A.reactUi);
    expect((await confirm('diya@joineazy.edu', A.reactUi)).status).toBe(403);
  });

  it('checks leadership per course: Aarav leads in CS301 but not in CS340', async () => {
    expect((await ack('aarav@joineazy.edu', A.queryLab)).status).toBe(403);
    expect((await confirm('diya@joineazy.edu', A.queryLab)).body.submission.status).toBe('SUBMITTED');
  });

  it('asks a new leader to redo step one', async () => {
    await ack('aarav@joineazy.edu', A.reactUi);
    await api().delete(`/api/groups/${G.alpha}/members/${U.aarav}`).set(await as('aarav@joineazy.edu'));
    expect((await confirm('diya@joineazy.edu', A.reactUi)).status).toBe(409);
    expect((await ack('diya@joineazy.edu', A.reactUi)).status).toBe(200);
    expect((await confirm('diya@joineazy.edu', A.reactUi)).body.submission.confirmedBy.id).toBe(U.diya);
  });

  it('allows a late submission and flags it', async () => {
    await ack('rohan@joineazy.edu', A.schema);
    expect((await confirm('rohan@joineazy.edu', A.schema)).body.submission).toMatchObject({ status: 'SUBMITTED', isLate: true });
  });

  it('shows late work as awaiting confirmation between the two steps', async () => {
    const step1 = await ack('rohan@joineazy.edu', A.schema);
    expect(step1.body.submission).toMatchObject({ status: 'ACKNOWLEDGED', isLate: true });
    const { counts } = (await open('prof@joineazy.edu', A.schema)).body;
    expect(counts).toEqual({ SUBMITTED: 2, ACKNOWLEDGED: 1, PENDING: 0, OVERDUE: 0 });
  });

  it('gives no credit to a student who joins after the group submitted', async () => {
    await api().post(`/api/groups/${G.alpha}/members`).set(await as('aarav@joineazy.edu')).send({ identifier: 'ST-106' });
    const course = (await api().get(`/api/courses/${C.fullStack}`).set(await as('ananya@joineazy.edu'))).body;
    const status = Object.fromEntries(course.assignments.map((a) => [a.id, a.submission.status]));
    expect(status).toMatchObject({ [A.schema]: 'NOT_ASSIGNED', [A.restApi]: 'NOT_ASSIGNED', [A.reactUi]: 'PENDING' });
    expect(course.totals).toMatchObject({ assigned: 3, submitted: 0 });

    const overview = (await api().get(`/api/courses/${C.fullStack}`).set(await prof())).body;
    const row = (id) => overview.studentMatrix.find((s) => s.userId === id);
    expect(row(U.ananya)).toMatchObject({ targeted: 3, submitted: 0 });
    expect(row(U.aarav)).toMatchObject({ targeted: 5, submitted: 2 });
  });

  it('is student-only', async () => {
    expect((await ack('prof@joineazy.edu', A.reactUi)).status).toBe(403);
  });
});

describe('individual submission', () => {
  it('belongs to one student, without needing a group or a leader', async () => {
    // Diya is a plain member in CS301; Ananya has no group there.
    expect((await ack('ananya@joineazy.edu', A.gitReflection)).body.submission.status).toBe('ACKNOWLEDGED');
    expect((await confirm('ananya@joineazy.edu', A.gitReflection)).body.submission).toMatchObject({
      status: 'SUBMITTED', confirmedBy: { id: U.ananya },
    });
    expect((await open('aarav@joineazy.edu', A.gitReflection)).body.assignment.submission.status).toBe('PENDING');
    expect((await ack('diya@joineazy.edu', A.gitReflection)).body.error.message).toBe('You have already submitted this assignment.');
  });

  it('doesn’t let one student’s step one unlock another’s step two', async () => {
    await ack('aarav@joineazy.edu', A.gitReflection);
    expect((await confirm('diya@joineazy.edu', A.normalization)).status).toBe(409);
    expect((await confirm('rohan@joineazy.edu', A.gitReflection)).status).toBe(409);
  });
});
