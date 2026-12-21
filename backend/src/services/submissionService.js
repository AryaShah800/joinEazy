import { withTransaction } from '../config/db.js';
import { conflict, notFound } from '../lib/errors.js';
import { listForGroup } from '../repositories/assignmentRepository.js';
import { findMembership } from '../repositories/groupRepository.js';
import * as submissions from '../repositories/submissionRepository.js';
import { toStudentView } from './assignmentService.js';

const STEP_ONE_REQUIRED = 'Confirm that your work is uploaded (step 1) before the final confirmation.';

async function loadContext(db, user, assignmentId) {
  const membership = await findMembership(db, user.id);
  if (!membership) throw conflict('Join or create a group before confirming a submission.');
  const [row] = await listForGroup(db, { groupId: membership.groupId, userId: user.id, assignmentId });
  if (!row) throw notFound('Assignment not found.');
  return { groupId: membership.groupId };
}

async function view(db, user, assignmentId, groupId) {
  const [row] = await listForGroup(db, { groupId, userId: user.id, assignmentId });
  return toStudentView(row);
}

export function acknowledge(user, assignmentId) {
  return withTransaction(async (db) => {
    const { groupId } = await loadContext(db, user, assignmentId);
    const ok = await submissions.acknowledge(db, { assignmentId, groupId, userId: user.id });
    if (!ok) throw conflict('Your group has already submitted this assignment.');
    return view(db, user, assignmentId, groupId);
  });
}

export function confirm(user, assignmentId, { notes }) {
  return withTransaction(async (db) => {
    const { groupId } = await loadContext(db, user, assignmentId);
    const confirmed = await submissions.confirm(db, { assignmentId, groupId, userId: user.id, notes });
    if (!confirmed) {
      const existing = await submissions.find(db, { assignmentId, groupId });
      if (existing?.status !== 'SUBMITTED') throw conflict(STEP_ONE_REQUIRED);
    }
    return view(db, user, assignmentId, groupId);
  });
}
