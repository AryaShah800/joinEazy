import { Router } from 'express';
import * as groups from '../controllers/groupController.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { addMemberSchema, createGroupSchema, groupParams, memberParams } from '../validators/groups.js';

const studentOnly = requireRole('STUDENT');

export const groupRouter = Router()
  .get('/', groups.list)
  .post('/', studentOnly, validate({ body: createGroupSchema }), groups.create)
  .post('/:groupId/members', studentOnly, validate({ params: groupParams, body: addMemberSchema }), groups.addMember)
  .delete('/:groupId/members/:userId', studentOnly, validate({ params: memberParams }), groups.removeMember);
