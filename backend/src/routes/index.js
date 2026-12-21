import { Router } from 'express';
import { query } from '../config/db.js';
import { authenticate } from '../middleware/authenticate.js';
import { analyticsRouter } from './analytics.js';
import { assignmentRouter } from './assignments.js';
import { authRouter } from './auth.js';
import { groupRouter } from './groups.js';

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
apiRouter.use('/groups', authenticate, groupRouter);
apiRouter.use('/assignments', authenticate, assignmentRouter);
apiRouter.use('/analytics', authenticate, analyticsRouter);
