import { pool, withTransaction } from '../config/db.js';
import { badRequest, notFound } from '../lib/errors.js';
import * as assignments from '../repositories/assignmentRepository.js';
import * as groups from '../repositories/groupRepository.js';

export function toStudentView(row) {
  const {
    status, isLate, acknowledgedByMe, acknowledgedAt, acknowledgedBy, confirmedAt, confirmedBy, notes, ...assignment
  } = row;
  return {
    ...assignment,
    submission: { status, isLate, acknowledgedByMe, acknowledgedAt, acknowledgedBy, confirmedAt, confirmedBy, notes },
  };
}

export async function listForUser(user) {
  if (user.role === 'ADMIN') return { assignments: await assignments.listWithCounts(pool) };

  const group = await groups.findForUser(pool, user.id);
  const rows = await assignments.listForGroup(pool, { groupId: group?.id ?? null, userId: user.id });
  return {
    group: group ? { id: group.id, name: group.name } : null,
    assignments: rows.map(toStudentView),
  };
}

export async function getWithGroupStatuses(id) {
  const assignment = await assignments.findById(pool, id);
  if (!assignment) throw notFound('Assignment not found.');
  return { assignment, groups: await assignments.groupStatuses(pool, id) };
}

async function assertGroupsExist(db, groupIds) {
  if ((await assignments.countExistingGroups(db, groupIds)) !== groupIds.length) {
    throw badRequest('One or more selected groups do not exist.');
  }
}

export function create(user, data) {
  return withTransaction(async (db) => {
    const groupIds = data.targetType === 'SPECIFIC_GROUPS' ? data.groupIds : [];
    await assertGroupsExist(db, groupIds);
    const id = await assignments.insert(db, { ...data, createdBy: user.id });
    await assignments.replaceTargets(db, id, groupIds);
    return assignments.findById(db, id);
  });
}

export function update(id, changes) {
  return withTransaction(async (db) => {
    if (!(await assignments.lockById(db, id))) throw notFound('Assignment not found.');
    await assignments.update(db, id, changes);
    if (changes.targetType) {
      const groupIds = changes.targetType === 'SPECIFIC_GROUPS' ? changes.groupIds : [];
      await assertGroupsExist(db, groupIds);
      await assignments.replaceTargets(db, id, groupIds);
    }
    return assignments.findById(db, id);
  });
}

export async function remove(id) {
  if (!(await assignments.remove(pool, id))) throw notFound('Assignment not found.');
}
