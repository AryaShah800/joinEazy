// Pure calculations over rows the course service reads in one snapshot, so every number on a page agrees.
const percent = (part, whole) => (whole === 0 ? 0 : Math.round((part / whole) * 100));

const isSubmitted = (row) => row.status === 'SUBMITTED';

function breakdownOf(rows) {
  const breakdown = { submitted: 0, acknowledged: 0, pending: 0, overdue: 0 };
  for (const row of rows) breakdown[row.status.toLowerCase()] += 1;
  return breakdown;
}

export function breakdownTotals(breakdown) {
  const expected = Object.values(breakdown).reduce((sum, n) => sum + n, 0);
  return { expected, submitted: breakdown.submitted, completionRate: percent(breakdown.submitted, expected) };
}

export function studentTotals(all) {
  const rows = all.filter((row) => row.status !== 'NOT_ASSIGNED');
  const totals = { assigned: rows.length, submitted: 0, acknowledged: 0, pending: 0, overdue: 0, late: 0, percent: 0 };
  for (const row of rows) {
    // Work waiting on a group still counts as pending for the student.
    totals[row.status === 'NO_GROUP' ? 'pending' : row.status.toLowerCase()] += 1;
    if (row.isLate) totals.late += 1;
  }
  totals.percent = percent(totals.submitted, totals.assigned);
  return totals;
}

const emptyCell = (assignmentId, status) => ({
  assignmentId, status, isLate: false, confirmedAt: null, confirmedBy: null,
});

function withTotals(statuses) {
  const targeted = statuses.filter((c) => c.status !== 'NOT_ASSIGNED').length;
  const submitted = statuses.filter(isSubmitted).length;
  return { targeted, submitted, rate: percent(submitted, targeted), statuses };
}

export function buildCourseOverview({ assignments, submissions, groups, students }) {
  const index = new Map(submissions.map((s) => [`${s.assignmentId}:${s.ownerId}`, s]));
  const cell = (assignmentId, ownerId) => {
    const row = index.get(`${assignmentId}:${ownerId}`);
    if (!row) return emptyCell(assignmentId, 'NOT_ASSIGNED');
    return { assignmentId, status: row.status, isLate: row.isLate, confirmedAt: row.confirmedAt, confirmedBy: row.confirmedBy };
  };
  const studentCell = (a, student) => {
    if (a.submissionType === 'INDIVIDUAL') return cell(a.id, student.userId);
    if (student.group) {
      const shared = cell(a.id, student.group.id);
      const joinedAfter = shared.confirmedAt && shared.confirmedAt < student.joinedAt;
      return joinedAfter ? emptyCell(a.id, 'NOT_ASSIGNED') : shared;
    }
    return emptyCell(a.id, a.targetType === 'ALL' ? 'NO_GROUP' : 'NOT_ASSIGNED');
  };

  const statusBreakdown = breakdownOf(submissions);
  return {
    kpis: {
      assignments: assignments.length,
      groups: groups.length,
      students: students.length,
      ungroupedStudents: students.filter((s) => !s.group).length,
      ...breakdownTotals(statusBreakdown),
    },
    statusBreakdown,
    assignments: assignments.map((a) => {
      const mine = submissions.filter((s) => s.assignmentId === a.id);
      const submitted = mine.filter(isSubmitted).length;
      return { ...a, targeted: mine.length, submitted, rate: percent(submitted, mine.length) };
    }),
    submissions,
    groupMatrix: groups.map((g) => ({
      groupId: g.id,
      name: g.name,
      members: g.members,
      ...withTotals(assignments.filter((a) => a.submissionType === 'GROUP').map((a) => cell(a.id, g.id))),
    })),
    studentMatrix: students.map((s) => ({ ...s, ...withTotals(assignments.map((a) => studentCell(a, s))) })),
  };
}
