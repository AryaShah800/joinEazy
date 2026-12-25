import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { pool } from '../src/config/db.js';
import { SEED_IDS } from '../src/db/seed.js';
import { api, bearer, loginAs } from './helpers/api.js';
import { resetDatabase } from './helpers/db.js';

const { courses: C, groups: G, users: U } = SEED_IDS;
const as = async (email) => bearer(await loginAs(email));
const memberIds = (group) => group.members.map((m) => m.userId);
const leaderOf = (group) => group.members.find((m) => m.memberRole === 'LEADER')?.userId;

beforeEach(() => resetDatabase());
afterAll(() => pool.end());

const create = async (email, courseId, name) =>
  api().post(`/api/courses/${courseId}/groups`).set(await as(email)).send({ name });
const courseFor = async (email, courseId) => (await api().get(`/api/courses/${courseId}`).set(await as(email))).body;

describe('a student’s group in a course', () => {
  it('shows their own group, leader first', async () => {
    const { group } = await courseFor('diya@joineazy.edu', C.fullStack);
    expect(group).toMatchObject({ id: G.alpha, courseId: C.fullStack, name: 'Alpha Builders' });
    expect(group.members.map((m) => [m.studentCode, m.memberRole])).toEqual([
      ['ST-101', 'LEADER'],
      ['ST-102', 'MEMBER'],
    ]);
  });

  it('is null for an ungrouped student, and differs per course', async () => {
    expect((await courseFor('ananya@joineazy.edu', C.fullStack)).group).toBeNull();
    expect((await courseFor('diya@joineazy.edu', C.databases)).group.name).toBe('Query Crew');
    expect((await courseFor('diya@joineazy.edu', C.dataViz)).group).toBeNull();
  });
});

describe('GET /api/courses/:courseId/groups', () => {
  it('returns the course’s groups to its professor only', async () => {
    const url = `/api/courses/${C.fullStack}/groups`;
    const res = await api().get(url).set(await as('prof@joineazy.edu'));
    expect(res.body.groups.map((g) => g.name)).toEqual(['Alpha Builders', 'Cloud Nine', 'Data Forge']);
    expect((await api().get(url).set(await as('prof.menon@joineazy.edu'))).status).toBe(404);
    expect((await api().get(url).set(await as('aarav@joineazy.edu'))).status).toBe(403);
  });
});

describe('POST /api/courses/:courseId/groups', () => {
  it('creates a group with the creator as leader', async () => {
    const res = await create('ananya@joineazy.edu', C.fullStack, '  Quantum Coders ');
    expect(res.status).toBe(201);
    expect(res.body.group).toMatchObject({ name: 'Quantum Coders', courseId: C.fullStack });
    expect(leaderOf(res.body.group)).toBe(U.ananya);
  });

  it('refuses a name made of invisible characters', async () => {
    expect((await create('ananya@joineazy.edu', C.fullStack, '\u200b\u200b')).status).toBe(400);
    expect((await create('ananya@joineazy.edu', C.fullStack, 'टीम एक')).status).toBe(201);
  });

  it('refuses a second group in the same course but allows one in another', async () => {
    expect((await create('diya@joineazy.edu', C.fullStack, 'Second Team')).status).toBe(409);
    expect((await create('diya@joineazy.edu', C.dataViz, 'Second Team')).status).toBe(201);
  });

  it('refuses a name already used in the course, ignoring case', async () => {
    const res = await create('ananya@joineazy.edu', C.fullStack, 'alpha builders');
    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('A group with this name already exists in this course.');
  });

  it('requires enrolment, and is student-only', async () => {
    expect((await create('ananya@joineazy.edu', C.databases, 'Outsiders')).status).toBe(403);
    expect((await create('prof@joineazy.edu', C.fullStack, 'Faculty')).status).toBe(403);
  });
});

describe('POST /api/groups/:groupId/members', () => {
  const add = async (email, groupId, identifier) =>
    api().post(`/api/groups/${groupId}/members`).set(await as(email)).send({ identifier });

  it('adds a student by a messy email', async () => {
    const res = await add('aarav@joineazy.edu', G.alpha, '  Ananya@JoinEazy.EDU ');
    expect(res.status).toBe(201);
    expect(memberIds(res.body.group)).toContain(U.ananya);
  });

  it('adds a student by a lowercase student ID, and any member may add', async () => {
    const res = await add('diya@joineazy.edu', G.alpha, 'st-106');
    expect(res.status).toBe(201);
    expect(res.body.group.members.find((m) => m.userId === U.ananya).memberRole).toBe('MEMBER');
  });

  it('forbids non-members from adding', async () => {
    expect((await add('kabir@joineazy.edu', G.alpha, 'ST-106')).status).toBe(403);
  });

  it('returns 404 for an unknown student', async () => {
    const res = await add('aarav@joineazy.edu', G.alpha, 'ST-999');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('No student found with that email or ID.');
  });

  it('refuses to add a professor', async () => {
    expect((await add('aarav@joineazy.edu', G.alpha, 'prof@joineazy.edu')).status).toBe(400);
  });

  it('refuses yourself, existing members and students in other groups with 409', async () => {
    expect((await add('aarav@joineazy.edu', G.alpha, 'ST-101')).status).toBe(409);
    expect((await add('aarav@joineazy.edu', G.alpha, 'diya@joineazy.edu')).status).toBe(409);
    const other = await add('aarav@joineazy.edu', G.alpha, 'ST-103');
    expect(other.status).toBe(409);
    expect(other.body.error.message).toBe('Kabir Singh is already in another group for this course.');
  });

  it('refuses a student who isn’t enrolled in the course', async () => {
    const res = await add('diya@joineazy.edu', G.queryCrew, 'ST-106');
    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('Ananya Rao isn’t enrolled in this course yet.');
  });

  it('returns 404 for a group that does not exist', async () => {
    expect((await add('aarav@joineazy.edu', '00000000-0000-4000-8000-000000000999', 'ST-106')).status).toBe(404);
  });

  it('returns 400 for a malformed group id', async () => {
    expect((await add('aarav@joineazy.edu', 'not-a-uuid', 'ST-106')).status).toBe(400);
  });
});

describe('DELETE /api/groups/:groupId/members/:userId', () => {
  const remove = async (email, groupId, userId) =>
    api().delete(`/api/groups/${groupId}/members/${userId}`).set(await as(email));

  it('lets the leader remove a member', async () => {
    const res = await remove('aarav@joineazy.edu', G.alpha, U.diya);
    expect(res.status).toBe(200);
    expect(memberIds(res.body.group)).toEqual([U.aarav]);
  });

  it('forbids a plain member from removing others', async () => {
    expect((await remove('diya@joineazy.edu', G.alpha, U.aarav)).status).toBe(403);
  });

  it('forbids outsiders', async () => {
    expect((await remove('kabir@joineazy.edu', G.alpha, U.diya)).status).toBe(403);
  });

  it('lets a member leave', async () => {
    const res = await remove('diya@joineazy.edu', G.alpha, U.diya);
    expect(res.status).toBe(200);
    expect(memberIds(res.body.group)).toEqual([U.aarav]);
  });

  it('hands leadership to the longest-standing member when the leader leaves', async () => {
    const res = await remove('aarav@joineazy.edu', G.alpha, U.aarav);
    expect(res.status).toBe(200);
    expect(leaderOf(res.body.group)).toBe(U.diya);
  });

  it('keeps the last member when the group has submission history', async () => {
    const res = await remove('rohan@joineazy.edu', G.dataForge, U.rohan);
    expect(res.status).toBe(409);
  });

  it('dissolves an empty group with no submissions', async () => {
    const created = await create('ananya@joineazy.edu', C.fullStack, 'Solo Team');
    const res = await remove('ananya@joineazy.edu', created.body.group.id, U.ananya);
    expect(res.status).toBe(200);
    expect(res.body.group).toBeNull();
    const list = await api().get(`/api/courses/${C.fullStack}/groups`).set(await as('prof@joineazy.edu'));
    expect(list.body.groups.map((g) => g.name)).not.toContain('Solo Team');
  });

  it('returns 404 when the target is not in the group', async () => {
    expect((await remove('aarav@joineazy.edu', G.alpha, U.kabir)).status).toBe(404);
  });
});
