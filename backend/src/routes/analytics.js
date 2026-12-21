import { Router } from 'express';
import * as analytics from '../controllers/analyticsController.js';
import { requireRole } from '../middleware/requireRole.js';

export const analyticsRouter = Router()
  .get('/student-progress', requireRole('STUDENT'), analytics.studentProgress)
  .get('/admin-overview', requireRole('ADMIN'), analytics.adminOverview);
