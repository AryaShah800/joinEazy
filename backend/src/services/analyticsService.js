import { pool, withReadSnapshot } from '../config/db.js';
import * as analytics from '../repositories/analyticsRepository.js';
import { listForGroup } from '../repositories/assignmentRepository.js';
import { findForUser, listAll } from '../repositories/groupRepository.js';

const percent = (part, whole) => (whole === 0 ? 0 : Math.round((part / whole) * 100));

function cell(assignmentId, pair) {
  if (!pair) return { assignmentId, status: 'NOT_ASSIGNED', isLate: false, confirmedAt: null, confirmedBy: null };
  const { groupId: _g, ...rest } = pair;
  return rest;
}

export async function adminOverview() {
  const [pairs, assignments, groups, students] = await withReadSnapshot(async (db) => [
    await analytics.targetedPairs(db),
    await analytics.assignmentHeaders(db),
    await listAll(db),
    await analytics.studentsWithGroups(db),
  ]);

  const pairIndex = new Map(pairs.map((p) => [`${p.assignmentId}:${p.groupId}`, p]));
  const pairFor = (assignmentId, groupId) => pairIndex.get(`${assignmentId}:${groupId}`);
  const submittedPairs = pairs.filter((p) => p.status === 'SUBMITTED').length;

  const statusBreakdown = { submitted: 0, acknowledged: 0, pending: 0, overdue: 0 };
  for (const p of pairs) statusBreakdown[p.status.toLowerCase()] += 1;

  const completionByAssignment = assignments.map((a) => {
    const mine = pairs.filter((p) => p.assignmentId === a.id);
    const submitted = mine.filter((p) => p.status === 'SUBMITTED').length;
    return { assignmentId: a.id, title: a.title, dueDate: a.dueDate, targeted: mine.length, submitted, rate: percent(submitted, mine.length) };
  });

  const groupMatrix = groups.map((g) => {
    const statuses = assignments.map((a) => cell(a.id, pairFor(a.id, g.id)));
    const targeted = statuses.filter((s) => s.status !== 'NOT_ASSIGNED').length;
    const submitted = statuses.filter((s) => s.status === 'SUBMITTED').length;
    return { groupId: g.id, name: g.name, members: g.members, targeted, submitted, rate: percent(submitted, targeted), statuses };
  });

  const studentMatrix = students.map((s) => {
    const statuses = assignments.map((a) => {
      if (s.group) return cell(a.id, pairFor(a.id, s.group.id));
      return a.targetType === 'ALL'
        ? { assignmentId: a.id, status: 'NO_GROUP', isLate: false, confirmedAt: null, confirmedBy: null }
        : cell(a.id, null);
    });
    const targeted = statuses.filter((c) => c.status !== 'NOT_ASSIGNED').length;
    const submitted = statuses.filter((c) => c.status === 'SUBMITTED').length;
    return { ...s, targeted, submitted, statuses };
  });

  return {
    kpis: {
      assignments: assignments.length,
      groups: groups.length,
      students: students.length,
      ungroupedStudents: students.filter((s) => !s.group).length,
      targetedPairs: pairs.length,
      submittedPairs,
      completionRate: percent(submittedPairs, pairs.length),
    },
    statusBreakdown,
    completionByAssignment,
    assignments,
    groupMatrix,
    studentMatrix,
  };
}

export async function studentProgress(user) {
  const group = await findForUser(pool, user.id);
  const rows = await listForGroup(pool, { groupId: group?.id ?? null, userId: user.id });

  const totals = { assigned: rows.length, submitted: 0, acknowledged: 0, pending: 0, overdue: 0, late: 0, percent: 0 };
  for (const r of rows) {
    if (r.status === 'SUBMITTED') totals.submitted += 1;
    else if (r.status === 'ACKNOWLEDGED') totals.acknowledged += 1;
    else if (r.status === 'OVERDUE') totals.overdue += 1;
    else totals.pending += 1;
    if (r.isLate) totals.late += 1;
  }
  totals.percent = percent(totals.submitted, totals.assigned);

  return {
    group,
    totals,
    assignments: rows.map((r) => ({
      id: r.id,
      title: r.title,
      dueDate: r.dueDate,
      status: r.status,
      isLate: r.isLate,
      confirmedAt: r.confirmedAt,
      confirmedBy: r.confirmedBy,
    })),
  };
}
