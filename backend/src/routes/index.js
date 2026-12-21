import { Router } from 'express';
import { query } from '../config/db.js';
import { authRouter } from './auth.js';

export const apiRouter = Router();

apiRouter.get('/health', async (_req, res) => {
  try {
    await query('SELECT 1');
    res.json({ status: 'ok', db: 'connected' });
  } catch {
    res.status(503).json({ status: 'degraded', db: 'unreachable' });
  }
});

apiRouter.use('/auth', authRouter);
