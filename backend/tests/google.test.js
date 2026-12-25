import { OAuth2Client } from 'google-auth-library';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env.js';
import { pool } from '../src/config/db.js';
import { api } from './helpers/api.js';
import { count, resetDatabase } from './helpers/db.js';

let payload;

beforeAll(async () => {
  await resetDatabase();
  vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockImplementation(async ({ idToken, audience }) => {
    if (idToken !== 'good' || audience !== 'client-1') throw new Error('bad token');
    return { getPayload: () => payload };
  });
});
afterAll(() => pool.end());
beforeEach(() => {
  env.GOOGLE_CLIENT_ID = 'client-1';
  payload = { sub: 'g-1', email: 'Diya@Example.com', email_verified: true, name: 'Diya Rao' };
});

const google = (body) => api().post('/api/auth/google').send({ credential: 'good', ...body });

describe('Google sign-in', () => {
  it('asks a new student for a student ID, then creates and re-uses one account', async () => {
    const before = await count('users');
    const first = await google();
    expect(first.status).toBe(409);
    expect(first.body.error.code).toBe('STUDENT_ID_REQUIRED');
    expect(await count('users')).toBe(before);

    const created = await google({ studentCode: 'st-901' });
    expect(created.status).toBe(201);
    expect(created.body.user).toMatchObject({ email: 'diya@example.com', studentCode: 'ST-901', role: 'STUDENT' });

    const again = await google();
    expect(again.status).toBe(200);
    expect(again.body.user.id).toBe(created.body.user.id);
    expect(await count('users')).toBe(before + 1);
  });

  it('refuses a student ID that is already registered', async () => {
    payload = { ...payload, sub: 'g-2', email: 'other@example.com' };
    const res = await google({ studentCode: 'ST-901' });
    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('This student ID is already registered.');
  });

  it('links an existing password account only with its password', async () => {
    payload = { ...payload, sub: 'g-3', email: 'aarav@joineazy.edu' };
    const res = await google();
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('LINK_REQUIRED');
    expect((await google({ password: 'wrong' })).status).toBe(401);
    expect((await google()).body.error.code).toBe('LINK_REQUIRED');
    expect((await google({ password: 'Student@1234' })).status).toBe(200);
    expect((await google()).status).toBe(200);

    payload.sub = 'g-4';
    expect((await google({ password: 'Student@1234' })).status).toBe(409);
  });

  it('rejects forged tokens and unverified emails', async () => {
    expect((await google({ credential: 'forged', studentCode: 'ST-902' })).status).toBe(401);
    payload = { ...payload, sub: 'g-5', email: 'x@example.com', email_verified: false };
    expect((await google({ studentCode: 'ST-902' })).status).toBe(401);
  });

  it('answers 503 when Google sign-in is not configured', async () => {
    env.GOOGLE_CLIENT_ID = '';
    expect((await google()).status).toBe(503);
  });
});
