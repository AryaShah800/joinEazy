import { withTransaction } from '../config/db.js';
import { conflict, forbidden, notFound } from '../lib/errors.js';
import { findById, listForStudent, lockByIdShared } from '../repositories/assignmentRepository.js';
import { findMembership, lockGroupShared } from '../repositories/groupRepository.js';
import * as submissions from '../repositories/submissionRepository.js';
import { toStudentView } from './assignmentService.js';

const STEP_ONE_REQUIRED = 'Confirm that your work is uploaded (step 1) before the final confirmation.';
const NO_GROUP = 'Join or create a group before confirming a submission.';
const LEADER_ONLY = 'Only your group leader can confirm this submission.';

async function view(db, user, assignmentId) {
  const [row] = await listForStudent(db, { userId: user.id, assignmentId });
  if (!row) throw notFound('Assignment not found.');
  return toStudentView(row);
}

// Resolves who owns the submission: the student, or the group they lead.
// Shared locks, always assignment then group, keep retargeting and leadership changes
// from interleaving with a submission; membership is re-read once the group is locked.
async function loadOwner(db, user, assignmentId) {
  if (!(await lockByIdShared(db, assignmentId))) throw notFound('Assignment not found.');
  const { courseId, submissionType } = await findById(db, assignmentId);
  // Also rejects students who aren't enrolled or whose group isn't targeted.
  await view(db, user, assignmentId);
  if (submissionType === 'INDIVIDUAL') return { assignmentId, type: submissionType, ownerId: user.id, userId: user.id };

  const candidate = await findMembership(db, courseId, user.id);
  if (!candidate) throw conflict(NO_GROUP);
  await lockGroupShared(db, candidate.groupId);
  const membership = await findMembership(db, courseId, user.id);
  if (membership?.groupId !== candidate.groupId) throw conflict('Your group changed. Refresh and try again.');
  if (membership.memberRole !== 'LEADER') throw forbidden(LEADER_ONLY);
  await view(db, user, assignmentId);
  return { assignmentId, type: submissionType, ownerId: membership.groupId, userId: user.id };
}

export function acknowledge(user, assignmentId) {
  return withTransaction(async (db) => {
    const owner = await loadOwner(db, user, assignmentId);
    if (!(await submissions.acknowledge(db, owner))) {
      throw conflict(`${owner.type === 'GROUP' ? 'Your group has' : 'You have'} already submitted this assignment.`);
    }
    return view(db, user, assignmentId);
  });
}

export function confirm(user, assignmentId, { notes }) {
  return withTransaction(async (db) => {
    const owner = await loadOwner(db, user, assignmentId);
    if (!(await submissions.confirm(db, { ...owner, notes }))) {
      const existing = await submissions.find(db, owner);
      if (existing?.status !== 'SUBMITTED') throw conflict(STEP_ONE_REQUIRED);
    }
    return view(db, user, assignmentId);
  });
}
