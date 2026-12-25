import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';
import { pool, withTransaction } from '../config/db.js';

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export const SEED_IDS = {
  users: {
    prof: id(1),
    profMenon: id(2),
    aarav: id(101),
    diya: id(102),
    kabir: id(103),
    meera: id(104),
    rohan: id(105),
    ananya: id(106),
  },
  // fullStack is also the course that migration 003 moves Round 1 data into.
  courses: { fullStack: id(401), databases: id(402), dataViz: id(403), writing: id(404) },
  groups: {
    alpha: id(201),
    cloudNine: id(202),
    dataForge: id(203),
    queryCrew: id(204),
    indexMasters: id(205),
    chartSmiths: id(206),
  },
  assignments: {
    schema: id(301),
    restApi: id(302),
    reactUi: id(303),
    designReport: id(304),
    gitReflection: id(305),
    normalization: id(306),
    queryLab: id(307),
    indexReport: id(308),
    chartCritique: id(309),
    vizDashboard: id(310),
    proposal: id(311),
  },
};

export const DEMO_CREDENTIALS = {
  professor: { email: 'prof@joineazy.edu', password: 'Prof@1234' },
  student: { email: 'aarav@joineazy.edu', password: 'Student@1234' },
};

const { users: U, courses: C, groups: G, assignments: A } = SEED_IDS;

const professors = [
  [U.prof, 'Dr. Priya Nair', 'prof@joineazy.edu'],
  [U.profMenon, 'Dr. Arjun Menon', 'prof.menon@joineazy.edu'],
];

const students = [
  [U.aarav, 'Aarav Mehta', 'aarav@joineazy.edu', 'ST-101'],
  [U.diya, 'Diya Sharma', 'diya@joineazy.edu', 'ST-102'],
  [U.kabir, 'Kabir Singh', 'kabir@joineazy.edu', 'ST-103'],
  [U.meera, 'Meera Iyer', 'meera@joineazy.edu', 'ST-104'],
  [U.rohan, 'Rohan Gupta', 'rohan@joineazy.edu', 'ST-105'],
  [U.ananya, 'Ananya Rao', 'ananya@joineazy.edu', 'ST-106'],
];

const courses = [
  [C.fullStack, 'CS301', 'Full-Stack Engineering', 'Design, build and ship a complete web application, from schema to interface.', U.prof,
    [U.aarav, U.diya, U.kabir, U.meera, U.rohan, U.ananya]],
  [C.databases, 'CS340', 'Database Systems', 'Relational design, query planning and indexing with PostgreSQL.', U.prof,
    [U.aarav, U.diya, U.kabir, U.meera, U.rohan]],
  [C.dataViz, 'DS210', 'Data Visualization', 'Turn raw data into charts people can read and trust.', U.profMenon,
    [U.aarav, U.diya, U.kabir, U.ananya]],
  [C.writing, 'HU105', 'Technical Communication', 'Write proposals, reports and documentation that engineers actually read.', U.profMenon,
    [U.meera, U.rohan]],
];

// The first member listed leads. Aarav leads in CS301 but is a plain member in CS340.
const groups = [
  [G.alpha, C.fullStack, 'Alpha Builders', [U.aarav, U.diya]],
  [G.cloudNine, C.fullStack, 'Cloud Nine', [U.kabir, U.meera]],
  [G.dataForge, C.fullStack, 'Data Forge', [U.rohan]],
  [G.queryCrew, C.databases, 'Query Crew', [U.diya, U.aarav, U.meera]],
  [G.indexMasters, C.databases, 'Index Masters', [U.kabir, U.rohan]],
  [G.chartSmiths, C.dataViz, 'Chart Smiths', [U.aarav, U.kabir]],
];

const DAY = 24 * 60 * 60 * 1000;

// `days` is the due date relative to the moment of seeding.
const assignments = [
  { id: A.schema, course: C.fullStack, type: 'GROUP', days: -7, title: 'Relational Schema Design', slug: 'schema-design',
    description: 'Design a normalized PostgreSQL schema for a library system. Submit the ER diagram and DDL scripts as a single PDF.' },
  { id: A.restApi, course: C.fullStack, type: 'GROUP', days: 3, title: 'REST API Implementation', slug: 'rest-api',
    description: 'Build a versioned REST API with authentication, validation, and integration tests. Include a Postman collection.' },
  { id: A.reactUi, course: C.fullStack, type: 'GROUP', days: 10, title: 'React Dashboard UI', slug: 'react-dashboard',
    description: 'Implement a responsive analytics dashboard in React with accessible components and at least two chart types.',
    groups: [G.alpha, G.cloudNine] },
  { id: A.designReport, course: C.fullStack, type: 'GROUP', days: 21, title: 'System Design Report', slug: 'system-design',
    description: 'Write a 6-page report on scaling a real-time collaboration service. Cover caching, sharding, and failure modes.' },
  { id: A.gitReflection, course: C.fullStack, type: 'INDIVIDUAL', days: 5, title: 'Git Workflow Reflection', slug: 'git-reflection',
    description: 'In one page, describe a merge conflict you resolved, and what you would change about your team’s branching habits.' },
  { id: A.normalization, course: C.databases, type: 'INDIVIDUAL', days: 2, title: 'Normalization Worksheet', slug: 'normalization',
    description: 'Take the five sample tables to third normal form. Show each dependency you removed.' },
  { id: A.queryLab, course: C.databases, type: 'GROUP', days: 6, title: 'Query Optimization Lab', slug: 'query-lab',
    description: 'Use EXPLAIN ANALYZE to speed up the eight slow queries in the lab dataset. Record the plan before and after each change.' },
  { id: A.indexReport, course: C.databases, type: 'GROUP', days: -2, title: 'Index Benchmark Report', slug: 'index-benchmark',
    description: 'Benchmark B-tree, GIN and BRIN indexes on the supplied data, then recommend one for each workload.' },
  { id: A.chartCritique, course: C.dataViz, type: 'INDIVIDUAL', days: 4, title: 'Chart Critique', slug: 'chart-critique',
    description: 'Pick a published chart that misleads its readers. Explain why, then redraw it honestly.' },
  { id: A.vizDashboard, course: C.dataViz, type: 'GROUP', days: 14, title: 'Interactive Dashboard', slug: 'viz-dashboard',
    description: 'Build an interactive dashboard that answers three questions about a public dataset of your choice.' },
  { id: A.proposal, course: C.writing, type: 'INDIVIDUAL', days: 8, title: 'Project Proposal Draft', slug: 'proposal-draft',
    description: 'Draft a two-page proposal for a project you want funded. Lead with the problem, not the technology.' },
];

// Group work is signed off by the group's leader. [assignment, owner, signer, acknowledged, confirmed] in hours ago.
const submissions = [
  [A.schema, { group: G.alpha }, U.aarav, 200, 199],
  [A.schema, { group: G.cloudNine }, U.kabir, 150, 149],
  [A.restApi, { group: G.alpha }, U.aarav, 20, 19],
  [A.restApi, { group: G.cloudNine }, U.kabir, 2, null],
  [A.designReport, { group: G.dataForge }, U.rohan, 5, 5],
  [A.gitReflection, { student: U.diya }, U.diya, 30, 29],
  [A.gitReflection, { student: U.kabir }, U.kabir, 3, null],
  [A.normalization, { student: U.aarav }, U.aarav, 26, 25],
  [A.normalization, { student: U.kabir }, U.kabir, 12, 12],
  [A.normalization, { student: U.meera }, U.meera, 4, null],
  [A.indexReport, { group: G.queryCrew }, U.diya, 60, 59],
  [A.queryLab, { group: G.queryCrew }, U.diya, 6, null],
  [A.chartCritique, { student: U.ananya }, U.ananya, 9, 8],
];

let passwordHashes;

export async function seed({ reset = false, refreshDates = false, silent = false } = {}) {
  const now = Date.now();
  const hoursAgo = (h) => (h === null ? null : new Date(now - h * 60 * 60 * 1000));
  const dueDate = (a) => new Date(now + a.days * DAY);
  passwordHashes ??= Promise.all([bcrypt.hash('Prof@1234', 10), bcrypt.hash('Student@1234', 10)]);
  const [profHash, studentHash] = await passwordHashes;

  await withTransaction(async (client) => {
    if (reset) {
      await client.query(
        'TRUNCATE submissions, assignment_groups, assignments, group_members, groups, enrollments, courses, users CASCADE',
      );
    }
    const add = (table, row) => {
      const columns = Object.keys(row);
      return client.query(
        `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map((_, i) => `$${i + 1}`).join(', ')})
         ON CONFLICT DO NOTHING`,
        Object.values(row),
      );
    };

    for (const [userId, name, email] of professors) {
      await add('users', { id: userId, full_name: name, email, password_hash: profHash, role: 'ADMIN' });
    }
    for (const [userId, name, email, code] of students) {
      await add('users', { id: userId, full_name: name, email, student_code: code, password_hash: studentHash, role: 'STUDENT' });
    }

    for (const [courseId, code, title, description, professorId, enrolled] of courses) {
      await add('courses', { id: courseId, code, title, description, professor_id: professorId });
      for (const studentId of enrolled) await add('enrollments', { course_id: courseId, student_id: studentId });
    }

    for (const [groupId, courseId, name, members] of groups) {
      // Groups formed before any of the work below was signed off, so every member gets the credit.
      await add('groups', { id: groupId, course_id: courseId, name, created_by: members[0], created_at: hoursAgo(14 * 24) });
      for (const [i, userId] of members.entries()) {
        await add('group_members', {
          group_id: groupId, course_id: courseId, user_id: userId, member_role: i === 0 ? 'LEADER' : 'MEMBER',
          joined_at: hoursAgo(14 * 24 - i),
        });
      }
    }

    const professorOf = Object.fromEntries(courses.map(([courseId, , , , professorId]) => [courseId, professorId]));
    for (const a of assignments) {
      await add('assignments', {
        id: a.id,
        course_id: a.course,
        submission_type: a.type,
        title: a.title,
        description: a.description,
        onedrive_url: `https://1drv.ms/f/s!joineazy-${a.slug}`,
        due_date: dueDate(a),
        target_type: a.groups ? 'SPECIFIC_GROUPS' : 'ALL',
        created_by: professorOf[a.course],
      });
      for (const groupId of a.groups ?? []) {
        await add('assignment_groups', { assignment_id: a.id, group_id: groupId, course_id: a.course });
      }
      // Moves only the demo assignments' deadlines, so a long-lived demo keeps upcoming work.
      if (refreshDates) await client.query('UPDATE assignments SET due_date = $2 WHERE id = $1', [a.id, dueDate(a)]);
    }

    for (const [assignmentId, owner, signer, acknowledged, confirmed] of submissions) {
      await add('submissions', {
        assignment_id: assignmentId,
        group_id: owner.group ?? null,
        student_id: owner.student ?? null,
        status: confirmed === null ? 'ACKNOWLEDGED' : 'SUBMITTED',
        acknowledged_by: signer,
        acknowledged_at: hoursAgo(acknowledged),
        confirmed_by: confirmed === null ? null : signer,
        confirmed_at: hoursAgo(confirmed),
      });
    }
  });

  if (!silent) console.log(reset ? 'database reset and seeded' : 'seed data ensured');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  seed({ reset: process.argv.includes('--reset'), refreshDates: process.argv.includes('--refresh-dates') })
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
