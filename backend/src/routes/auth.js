import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import * as auth from '../controllers/authController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { googleSchema, loginSchema, registerSchema } from '../validators/auth.js';

const credentialLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, res) =>
    res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again in a few minutes.' } }),
});

export const authRouter = Router()
  .post('/register', credentialLimiter, validate({ body: registerSchema }), auth.register)
  .post('/login', credentialLimiter, validate({ body: loginSchema }), auth.login)
  .post('/google', credentialLimiter, validate({ body: googleSchema }), auth.google)
  .get('/me', authenticate, auth.me);
