import { pool, withReadSnapshot } from '../config/db.js';
import { forbidden, notFound } from '../lib/errors.js';
import * as assignments from '../repositories/assignmentRepository.js';
import * as courses from '../repositories/courseRepository.js';
import * as groups from '../repositories/groupRepository.js';
import { toStudentView } from './assignmentService.js';
import { buildCourseOverview, breakdownTotals, studentTotals } from './analyticsService.js';

const NOT_FOUND = 'Course not found.';

export async function requireTaughtCourse(db, user, courseId) {
  const course = await courses.findById(db, courseId);
  // Another professor's course is reported as missing, so its existence isn't revealed.
  if (course?.professor.id !== user.id) throw notFound(NOT_FOUND);
  return course;
}

export async function requireEnrolledCourse(db, user, courseId) {
  const course = await courses.findById(db, courseId);
  if (!course) throw notFound(NOT_FOUND);
  if (!(await courses.isEnrolled(db, courseId, user.id))) throw forbidden('Enrol in this course first.');
  return course;
}

export function listForUser(user) {
  return user.role === 'ADMIN' ? listTaught(user) : listForStudent(user);
}

async function listTaught(user) {
  const [taught, studentCount] = await withReadSnapshot(async (db) => [
    await courses.listForProfessor(db, user.id),
    await courses.countDistinctStudents(db, user.id),
  ]);
  return { courses: taught.map((c) => ({ ...c, ...breakdownTotals(c.statusBreakdown) })), studentCount };
}

async function listForStudent(user) {
  const [all, rows] = await withReadSnapshot(async (db) => [
    await courses.listForStudent(db, user.id),
    await assignments.listForStudent(db, { userId: user.id }),
  ]);
  const enrolled = [];
  const available = [];
  for (const { enrolled: isEnrolled, group, ...course } of all) {
    if (!isEnrolled) {
      available.push(course);
      continue;
    }
    const mine = rows.filter((r) => r.courseId === course.id);
    enrolled.push({
      ...course,
      group,
      totals: studentTotals(mine),
      assignments: mine.map(({ id, title, dueDate, submissionType, status, isLate }) => ({
        id, title, dueDate, submissionType, status, isLate,
      })),
    });
  }
  return { courses: enrolled, available };
}

export function getForUser(user, courseId) {
  return withReadSnapshot(async (db) => {
    if (user.role === 'ADMIN') {
      const course = await requireTaughtCourse(db, user, courseId);
      return {
        course,
        ...buildCourseOverview({
          assignments: await assignments.listForCourse(db, courseId),
          submissions: await assignments.submissionRows(db, { courseId }),
          groups: await groups.listForCourse(db, courseId),
          students: await courses.studentsWithGroups(db, courseId),
        }),
      };
    }
    const course = await requireEnrolledCourse(db, user, courseId);
    const rows = await assignments.listForStudent(db, { userId: user.id, courseId });
    return {
      course,
      group: await groups.findForUser(db, courseId, user.id),
      totals: studentTotals(rows),
      assignments: rows.map(toStudentView),
    };
  });
}

export async function create(user, data) {
  const id = await courses.insert(pool, { ...data, professorId: user.id });
  return courses.findById(pool, id);
}

export async function enroll(user, courseId) {
  const course = await courses.findById(pool, courseId);
  if (!course) throw notFound(NOT_FOUND);
  await courses.enroll(pool, courseId, user.id);
  return courses.findById(pool, courseId);
}
