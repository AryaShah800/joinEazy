import { Router } from 'express';
import * as courses from '../controllers/courseController.js';
import * as groups from '../controllers/groupController.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { courseParams, createCourseSchema } from '../validators/courses.js';
import { createGroupSchema } from '../validators/groups.js';

const adminOnly = requireRole('ADMIN');
const studentOnly = requireRole('STUDENT');
const byCourse = validate({ params: courseParams });

export const courseRouter = Router()
  .get('/', courses.list)
  .post('/', adminOnly, validate({ body: createCourseSchema }), courses.create)
  .get('/:courseId', byCourse, courses.getOne)
  .post('/:courseId/enroll', studentOnly, byCourse, courses.enroll)
  .get('/:courseId/groups', adminOnly, byCourse, groups.list)
  .post('/:courseId/groups', studentOnly, validate({ params: courseParams, body: createGroupSchema }), groups.create);
