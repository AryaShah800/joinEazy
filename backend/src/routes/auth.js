import { Router } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import * as auth from '../controllers/authController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { googleSchema, loginSchema, registerSchema } from '../validators/auth.js';

const limiter = (options) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) =>
      res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again in a few minutes.' } }),
    ...options,
  });

const credentialLimiter = limiter({ limit: env.AUTH_RATE_LIMIT_MAX });

// Wrong passwords only. Counted per account and address, so nobody can lock someone else out of an account.
const wrongPasswordLimiter = limiter({
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}:${req.valid.body.email}`,
});

export const authRouter = Router()
  .post('/register', credentialLimiter, validate({ body: registerSchema }), auth.register)
  .post('/login', credentialLimiter, validate({ body: loginSchema }), wrongPasswordLimiter, auth.login)
  .post('/google', credentialLimiter, validate({ body: googleSchema }), auth.google)
  .post('/logout', authenticate, auth.logout)
  .get('/me', authenticate, auth.me);
