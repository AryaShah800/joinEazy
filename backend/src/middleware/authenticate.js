import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { unauthorized } from '../lib/errors.js';
import { isRevoked } from '../repositories/sessionRepository.js';

const EXPIRED = 'Your session has expired. Please log in again.';

export function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, email: user.email }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '24h',
    jwtid: randomUUID(),
  });
}

function verify(token) {
  try {
    return jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch (err) {
    throw unauthorized(err.name === 'TokenExpiredError' ? EXPIRED : undefined);
  }
}

export async function authenticate(req, _res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) throw unauthorized();

  const payload = verify(token);
  // Tokens issued before sign-out was recorded have no id; they run out within 24 hours.
  if (payload.jti && (await isRevoked(payload.jti))) throw unauthorized(EXPIRED);
  req.user = { id: payload.sub, role: payload.role, email: payload.email };
  req.session = { jti: payload.jti, expiresAt: new Date(payload.exp * 1000) };
  next();
}
