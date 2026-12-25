import { Router } from 'express';
import { query } from '../config/db.js';
import { authenticate } from '../middleware/authenticate.js';
import { assignmentRouter } from './assignments.js';
import { authRouter } from './auth.js';
import { courseRouter } from './courses.js';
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
apiRouter.use('/courses', authenticate, courseRouter);
apiRouter.use('/groups', authenticate, groupRouter);
apiRouter.use('/assignments', authenticate, assignmentRouter);
