import { pool, withTransaction } from '../config/db.js';
import { badRequest, conflict, forbidden, notFound } from '../lib/errors.js';
import { isEnrolled } from '../repositories/courseRepository.js';
import * as groups from '../repositories/groupRepository.js';
import { findByIdentifier } from '../repositories/userRepository.js';
import { requireEnrolledCourse, requireTaughtCourse } from './courseService.js';

export async function listForCourse(user, courseId) {
  await requireTaughtCourse(pool, user, courseId);
  return groups.listForCourse(pool, courseId);
}

export function createGroup(user, courseId, { name }) {
  return withTransaction(async (db) => {
    await requireEnrolledCourse(db, user, courseId);
    if (await groups.findMembership(db, courseId, user.id)) {
      throw conflict('You are already in a group for this course. Leave it before creating a new one.');
    }
    const groupId = await groups.insertGroup(db, { courseId, name, createdBy: user.id });
    await groups.insertMember(db, { groupId, courseId, userId: user.id, memberRole: 'LEADER' });
    return groups.findById(db, groupId);
  });
}

// Locks the group row so concurrent membership changes on one group are serialized.
async function requireMembership(db, groupId, userId) {
  const group = await groups.lockGroup(db, groupId);
  if (!group) throw notFound('Group not found.');
  const membership = await groups.findMembership(db, group.courseId, userId);
  if (membership?.groupId !== groupId) throw forbidden('You are not a member of this group.');
  return { ...membership, courseId: group.courseId };
}

export function addMember(user, groupId, { identifier }) {
  return withTransaction(async (db) => {
    const { courseId } = await requireMembership(db, groupId, user.id);

    const target = await findByIdentifier(db, identifier);
    if (!target) throw notFound('No student found with that email or ID.');
    if (target.role === 'ADMIN') throw badRequest('Professors cannot be added to student groups.');
    if (target.id === user.id) throw conflict('You are already in this group.');
    if (!(await isEnrolled(db, courseId, target.id))) throw conflict(`${target.fullName} isn’t enrolled in this course yet.`);

    const existing = await groups.findMembership(db, courseId, target.id);
    if (existing?.groupId === groupId) throw conflict(`${target.fullName} is already a member of this group.`);
    if (existing) throw conflict(`${target.fullName} is already in another group for this course.`);

    await groups.insertMember(db, { groupId, courseId, userId: target.id, memberRole: 'MEMBER' });
    return groups.findById(db, groupId);
  });
}

export function removeMember(user, groupId, targetUserId) {
  return withTransaction(async (db) => {
    const requester = await requireMembership(db, groupId, user.id);
    const leaving = targetUserId === user.id;

    if (!leaving) {
      if (requester.memberRole !== 'LEADER') throw forbidden('Only the group leader can remove members.');
      const target = await groups.findMembership(db, requester.courseId, targetUserId);
      if (target?.groupId !== groupId) throw notFound('That student is not in this group.');
      await groups.deleteMember(db, { groupId, userId: targetUserId });
      return groups.findById(db, groupId);
    }

    if ((await groups.countMembers(db, groupId)) === 1) {
      if (await groups.hasSubmissions(db, groupId)) {
        throw conflict('This group has submission history, so its last member cannot leave.');
      }
      await groups.deleteGroup(db, groupId);
      return null;
    }

    await groups.deleteMember(db, { groupId, userId: user.id });
    if (requester.memberRole === 'LEADER') await groups.promoteLongestStandingMember(db, groupId);
    return groups.findById(db, groupId);
  });
}
