import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { pool } from '../src/config/db.js';
import { authenticate } from '../src/middleware/authenticate.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { requireRole } from '../src/middleware/requireRole.js';
import { api, bearer, loginAs } from './helpers/api.js';
import { resetDatabase } from './helpers/db.js';

const newStudent = {
  fullName: 'Ishaan Verma',
  email: 'ishaan@joineazy.edu',
  studentCode: 'st-201',
  password: 'Secure@123',
};

beforeAll(() => resetDatabase());
afterAll(() => pool.end());

describe('auth', () => {
  it('reports health with a live database', async () => {
    const res = await api().get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', db: 'connected' });
  });

  it('registers a student and returns a token', async () => {
    const res = await api().post('/api/auth/register').send(newStudent);
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({
      fullName: 'Ishaan Verma',
      email: 'ishaan@joineazy.edu',
      studentCode: 'ST-201',
      role: 'STUDENT',
    });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.redirectTo).toBe('/student');
  });

  it('ignores a role field so nobody can self-register as admin', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ ...newStudent, email: 'sneaky@joineazy.edu', studentCode: 'ST-202', role: 'ADMIN' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('STUDENT');
  });

  it('rejects a duplicate email with 409 in the error shape', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ ...newStudent, email: ' Ishaan@JoinEazy.edu ', studentCode: 'ST-203' });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      error: { code: 'CONFLICT', message: 'An account with this email already exists.' },
    });
  });

  it('rejects a password made of spaces, and long names in plain words', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ ...newStudent, fullName: 'x'.repeat(81), email: 'blank@joineazy.edu', studentCode: 'ST-204', password: ' '.repeat(8) });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual({
      fullName: ['Use at most 80 characters.'],
      password: ['Password must be at least 8 characters, not counting spaces at the ends.'],
    });
  });

  it('rejects a duplicate student ID with 409', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ ...newStudent, email: 'other@joineazy.edu', studentCode: 'ST-101' });
    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('This student ID is already registered.');
  });

  it('returns field-level details for invalid input', async () => {
    const res = await api().post('/api/auth/register').send({ email: 'nope', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Object.keys(res.body.error.details)).toEqual(
      expect.arrayContaining(['fullName', 'email', 'studentCode', 'password']),
    );
  });

  it('logs in with a case-insensitive, trimmed email', async () => {
    const res = await api()
      .post('/api/auth/login')
      .send({ email: '  Aarav@JoinEazy.EDU ', password: 'Student@1234' });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ email: 'aarav@joineazy.edu', role: 'STUDENT', studentCode: 'ST-101' });
  });

  it('tells each role where to go after signing in', async () => {
    const login = (email, password) => api().post('/api/auth/login').send({ email, password });
    expect((await login('aarav@joineazy.edu', 'Student@1234')).body.redirectTo).toBe('/student');
    expect((await login('prof@joineazy.edu', 'Prof@1234')).body.redirectTo).toBe('/professor');
  });

  it('rejects a wrong password with a generic 401', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'aarav@joineazy.edu', password: 'wrong-pass' });
    expect(res.status).toBe(401);
    expect(res.body.error).toEqual({ code: 'UNAUTHORIZED', message: 'Invalid email or password.' });
  });

  it('blocks sign-in to an account after 10 wrong passwords, without locking other accounts', async () => {
    const login = (email, password) => api().post('/api/auth/login').send({ email, password });
    for (let i = 0; i < 10; i += 1) expect((await login('meera@joineazy.edu', `wrong-${i}`)).status).toBe(401);
    const blocked = await login('meera@joineazy.edu', 'Student@1234');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect((await login('rohan@joineazy.edu', 'Student@1234')).status).toBe(200);
  });

  it('doesn’t count successful sign-ins towards the limit', async () => {
    const login = () => api().post('/api/auth/login').send({ email: 'kabir@joineazy.edu', password: 'Student@1234' });
    for (let i = 0; i < 11; i += 1) expect((await login()).status).toBe(200);
  });

  it('ends only the signed-out session', async () => {
    const login = async () =>
      (await api().post('/api/auth/login').send({ email: 'diya@joineazy.edu', password: 'Student@1234' })).body.token;
    const [here, elsewhere] = [await login(), await login()];
    expect((await api().post('/api/auth/logout').set(bearer(here))).status).toBe(204);
    expect((await api().get('/api/auth/me').set(bearer(here))).status).toBe(401);
    expect((await api().get('/api/courses').set(bearer(here))).status).toBe(401);
    expect((await api().get('/api/auth/me').set(bearer(elsewhere))).status).toBe(200);
  });

  it('returns the current user from /auth/me', async () => {
    const token = await loginAs('prof@joineazy.edu');
    const res = await api().get('/api/auth/me').set(bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ email: 'prof@joineazy.edu', role: 'ADMIN', studentCode: null });
  });

  it('rejects missing, malformed and expired tokens with 401', async () => {
    expect((await api().get('/api/auth/me')).status).toBe(401);
    expect((await api().get('/api/auth/me').set(bearer('garbage'))).status).toBe(401);
    const expired = jwt.sign(
      { sub: '00000000-0000-4000-8000-000000000101', role: 'STUDENT', email: 'aarav@joineazy.edu' },
      process.env.JWT_SECRET,
      { algorithm: 'HS256', expiresIn: -10 },
    );
    const res = await api().get('/api/auth/me').set(bearer(expired));
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects a token signed with another secret', async () => {
    const forged = jwt.sign({ sub: 'x', role: 'ADMIN', email: 'x@y.z' }, 'another-secret-another-secret-another', {
      algorithm: 'HS256',
    });
    expect((await api().get('/api/auth/me').set(bearer(forged))).status).toBe(401);
  });

  it('answers unknown API routes with a 404 in the error shape', async () => {
    const res = await api().get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('rejects malformed JSON with 400', async () => {
    const res = await api().post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });
});

describe('requireRole', () => {
  const guarded = express()
    .get('/admin-only', authenticate, requireRole('ADMIN'), (_req, res) => res.json({ ok: true }))
    .use(errorHandler);

  it('lets the right role through and blocks the other with 403', async () => {
    const studentToken = await loginAs('aarav@joineazy.edu');
    const adminToken = await loginAs('prof@joineazy.edu');
    const denied = await request(guarded).get('/admin-only').set(bearer(studentToken));
    expect(denied.status).toBe(403);
    expect(denied.body.error.code).toBe('FORBIDDEN');
    expect((await request(guarded).get('/admin-only').set(bearer(adminToken))).status).toBe(200);
  });
});
