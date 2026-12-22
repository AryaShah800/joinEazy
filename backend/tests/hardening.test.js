import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { pool } from '../src/config/db.js';
import { SEED_IDS } from '../src/db/seed.js';
import { api, bearer, loginAs } from './helpers/api.js';
import { resetDatabase } from './helpers/db.js';

beforeAll(() => resetDatabase());
afterAll(() => pool.end());

describe('database outages', () => {
  it('returns 503 with a clear message when the database is unreachable', async () => {
    const refused = Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:5433'), { code: 'ECONNREFUSED' });
    const spy = vi.spyOn(pool, 'query').mockRejectedValueOnce(refused);
    try {
      const res = await api().post('/api/auth/login').send({ email: 'prof@joineazy.edu', password: 'Prof@1234' });
      expect(res.status).toBe(503);
      expect(res.body.error.code).toBe('SERVICE_UNAVAILABLE');
    } finally {
      spy.mockRestore();
    }
  });

  it('listens for idle-client errors so a dropped connection cannot crash the process', () => {
    expect(pool.listenerCount('error')).toBeGreaterThan(0);
  });
});

describe('input hardening', () => {
  it('accepts uppercase UUIDs in route params', async () => {
    const auth = bearer(await loginAs('aarav@joineazy.edu'));
    const res = await api()
      .post(`/api/groups/${SEED_IDS.groups.alpha.toUpperCase()}/members`)
      .set(auth)
      .send({ identifier: 'ST-106' });
    expect(res.status).toBe(201);
  });

  it('rejects passwords longer than 72 bytes even when under 72 characters', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ fullName: 'Multi Byte', email: 'mb@joineazy.edu', studentCode: 'ST-300', password: 'é'.repeat(40) });
    expect(res.status).toBe(400);
    expect(res.body.error.details.password).toBeDefined();
  });

  it('returns 413 for an oversized body', async () => {
    const res = await api()
      .post('/api/auth/login')
      .send({ email: 'a@b.co', password: 'x'.repeat(200_000) });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('explains an empty PATCH instead of returning empty details', async () => {
    const auth = bearer(await loginAs('prof@joineazy.edu'));
    const res = await api().patch(`/api/assignments/${SEED_IDS.assignments.restApi}`).set(auth).send({});
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Send at least one field to update.');
  });
});
