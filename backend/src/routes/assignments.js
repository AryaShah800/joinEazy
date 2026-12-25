import { Router } from 'express';
import * as assignments from '../controllers/assignmentController.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import {
  assignmentParams,
  confirmSubmissionSchema,
  createAssignmentSchema,
  submissionFilterQuery,
  updateAssignmentSchema,
} from '../validators/assignments.js';

const adminOnly = requireRole('ADMIN');
const studentOnly = requireRole('STUDENT');
const byId = validate({ params: assignmentParams });

export const assignmentRouter = Router()
  .post('/', adminOnly, validate({ body: createAssignmentSchema }), assignments.create)
  .get('/:id', validate({ params: assignmentParams, query: submissionFilterQuery }), assignments.getOne)
  .patch('/:id', adminOnly, validate({ params: assignmentParams, body: updateAssignmentSchema }), assignments.update)
  .delete('/:id', adminOnly, byId, assignments.remove)
  .post('/:id/submission/acknowledge', studentOnly, byId, assignments.acknowledge)
  .post(
    '/:id/submission/confirm',
    studentOnly,
    validate({ params: assignmentParams, body: confirmSubmissionSchema }),
    assignments.confirm,
  );
