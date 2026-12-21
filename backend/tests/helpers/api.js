import request from 'supertest';
import { createApp } from '../../src/app.js';

export const app = createApp();
export const api = () => request(app);

export async function loginAs(email, password = email.startsWith('prof') ? 'Prof@1234' : 'Student@1234') {
  const res = await api().post('/api/auth/login').send({ email, password });
  if (res.status !== 200) throw new Error(`login failed for ${email}: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.token;
}

export const bearer = (token) => ({ Authorization: `Bearer ${token}` });
