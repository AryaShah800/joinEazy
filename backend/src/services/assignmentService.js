import { pool, withReadSnapshot, withTransaction } from '../config/db.js';
import { AppError, badRequest, conflict, notFound } from '../lib/errors.js';
import * as assignments from '../repositories/assignmentRepository.js';
import * as courses from '../repositories/courseRepository.js';
import * as groups from '../repositories/groupRepository.js';
import { newValueErrors } from '../validators/assignments.js';

const NOT_FOUND = 'Assignment not found.';

export function toStudentView(row) {
  const {
    status, isLate, canSubmit, acknowledgedByMe, acknowledgedAt, acknowledgedBy, confirmedAt, confirmedBy, notes,
    ...assignment
  } = row;
  return {
    ...assignment,
    submission: {
      status, isLate, canSubmit, acknowledgedByMe, acknowledgedAt, acknowledgedBy, confirmedAt, confirmedBy, notes,
    },
  };
}

async function requireOwn(db, user, id) {
  const assignment = await assignments.findById(db, id);
  const course = assignment && (await courses.findById(db, assignment.courseId));
  if (course?.professor.id !== user.id) throw notFound(NOT_FOUND);
  return { assignment, course };
}

export function getForUser(user, id, { status } = {}) {
  return withReadSnapshot(async (db) => {
    if (user.role === 'ADMIN') {
      const { assignment, course } = await requireOwn(db, user, id);
      const rows = await assignments.submissionRows(db, { courseId: course.id, assignmentId: id });
      const counts = { SUBMITTED: 0, ACKNOWLEDGED: 0, PENDING: 0, OVERDUE: 0 };
      for (const row of rows) counts[row.status] += 1;
      return { course, assignment, counts, submissions: status ? rows.filter((r) => r.status === status) : rows };
    }
    const [row] = await assignments.listForStudent(db, { userId: user.id, assignmentId: id });
    if (!row) throw notFound(NOT_FOUND);
    return {
      course: await courses.findById(db, row.courseId),
      group: await groups.findForUser(db, row.courseId, user.id),
      assignment: toStudentView(row),
    };
  });
}

async function assertCourseGroups(db, courseId, groupIds) {
  if ((await assignments.countCourseGroups(db, courseId, groupIds)) !== groupIds.length) {
    throw badRequest('One or more selected groups are not in this course.');
  }
}

function assertNewValues(values) {
  const details = newValueErrors(values);
  if (Object.keys(details).length) throw new AppError(400, 'VALIDATION_ERROR', 'Some fields are invalid.', details);
}

export async function create(user, data) {
  assertNewValues(data);
  return withTransaction(async (db) => {
    const course = await courses.findById(db, data.courseId);
    if (course?.professor.id !== user.id) throw notFound('Course not found.');
    const groupIds = data.targetType === 'SPECIFIC_GROUPS' ? data.groupIds : [];
    await assertCourseGroups(db, data.courseId, groupIds);
    const id = await assignments.insert(db, { ...data, createdBy: user.id });
    await assignments.replaceTargets(db, id, groupIds);
    return assignments.findById(db, id);
  });
}

export function update(user, id, input) {
  return withTransaction(async (db) => {
    if (!(await assignments.lockById(db, id))) throw notFound(NOT_FOUND);
    const { assignment } = await requireOwn(db, user, id);
    const changes = { ...input };
    assertNewValues({
      dueDate: Date.parse(changes.dueDate) === assignment.dueDate.getTime() ? undefined : changes.dueDate,
      onedriveUrl: changes.onedriveUrl === assignment.onedriveUrl ? undefined : changes.onedriveUrl,
    });
    const type = changes.submissionType ?? assignment.submissionType;

    if (type !== assignment.submissionType && (await assignments.hasSubmissions(db, id))) {
      throw conflict('The submission type can’t change once someone has started submitting.');
    }
    if (type === 'INDIVIDUAL') {
      if (changes.targetType === 'SPECIFIC_GROUPS') throw badRequest('Individual assignments go to every enrolled student.');
      changes.targetType = 'ALL';
    }

    const groupIds = changes.targetType === 'SPECIFIC_GROUPS' ? changes.groupIds : [];
    if (changes.targetType) {
      await assertCourseGroups(db, assignment.courseId, groupIds);
      // Cleared before the type changes and refilled after, so no intermediate state breaks a constraint.
      await assignments.replaceTargets(db, id, []);
    }
    await assignments.update(db, id, changes);
    if (groupIds.length) await assignments.replaceTargets(db, id, groupIds);
    return assignments.findById(db, id);
  });
}

export async function remove(user, id) {
  await requireOwn(pool, user, id);
  await assignments.remove(pool, id);
}
