import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';
import { pool, withTransaction } from '../config/db.js';

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export const SEED_IDS = {
  users: {
    prof: id(1),
    aarav: id(101),
    diya: id(102),
    kabir: id(103),
    meera: id(104),
    rohan: id(105),
    ananya: id(106),
  },
  groups: { alpha: id(201), cloudNine: id(202), dataForge: id(203) },
  assignments: { schema: id(301), restApi: id(302), reactUi: id(303), designReport: id(304) },
};

export const DEMO_CREDENTIALS = {
  professor: { email: 'prof@joineazy.edu', password: 'Prof@1234' },
  student: { email: 'aarav@joineazy.edu', password: 'Student@1234' },
};

const { users: U, groups: G, assignments: A } = SEED_IDS;

const students = [
  [U.aarav, 'Aarav Mehta', 'aarav@joineazy.edu', 'ST-101'],
  [U.diya, 'Diya Sharma', 'diya@joineazy.edu', 'ST-102'],
  [U.kabir, 'Kabir Singh', 'kabir@joineazy.edu', 'ST-103'],
  [U.meera, 'Meera Iyer', 'meera@joineazy.edu', 'ST-104'],
  [U.rohan, 'Rohan Gupta', 'rohan@joineazy.edu', 'ST-105'],
  [U.ananya, 'Ananya Rao', 'ananya@joineazy.edu', 'ST-106'],
];

const groups = [
  [G.alpha, 'Alpha Builders', U.aarav, [[U.aarav, 'LEADER'], [U.diya, 'MEMBER']]],
  [G.cloudNine, 'Cloud Nine', U.kabir, [[U.kabir, 'LEADER'], [U.meera, 'MEMBER']]],
  [G.dataForge, 'Data Forge', U.rohan, [[U.rohan, 'LEADER']]],
];

const DAY = 24 * 60 * 60 * 1000;

function buildAssignments(now) {
  return [
    {
      id: A.schema,
      title: 'Relational Schema Design',
      description:
        'Design a normalized PostgreSQL schema for a library system. Submit the ER diagram and DDL scripts as a single PDF.',
      url: 'https://1drv.ms/f/s!joineazy-schema-design',
      due: new Date(now - 7 * DAY),
      target: 'ALL',
    },
    {
      id: A.restApi,
      title: 'REST API Implementation',
      description:
        'Build a versioned REST API with authentication, validation, and integration tests. Include a Postman collection.',
      url: 'https://1drv.ms/f/s!joineazy-rest-api',
      due: new Date(now + 3 * DAY),
      target: 'ALL',
    },
    {
      id: A.reactUi,
      title: 'React Dashboard UI',
      description:
        'Implement a responsive analytics dashboard in React with accessible components and at least two chart types.',
      url: 'https://1drv.ms/f/s!joineazy-react-dashboard',
      due: new Date(now + 10 * DAY),
      target: 'SPECIFIC_GROUPS',
      groups: [G.alpha, G.cloudNine],
    },
    {
      id: A.designReport,
      title: 'System Design Report',
      description:
        'Write a 6-page report on scaling a real-time collaboration service. Cover caching, sharding, and failure modes.',
      url: 'https://1drv.ms/f/s!joineazy-system-design',
      due: new Date(now + 21 * DAY),
      target: 'ALL',
    },
  ];
}

function buildSubmissions(now) {
  const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000);
  return [
    [A.schema, G.alpha, 'SUBMITTED', U.aarav, hoursAgo(200), U.aarav, hoursAgo(199)],
    [A.schema, G.cloudNine, 'SUBMITTED', U.meera, hoursAgo(150), U.meera, hoursAgo(149)],
    [A.restApi, G.alpha, 'SUBMITTED', U.diya, hoursAgo(20), U.diya, hoursAgo(19)],
    [A.restApi, G.cloudNine, 'ACKNOWLEDGED', U.kabir, hoursAgo(2), null, null],
    [A.designReport, G.dataForge, 'SUBMITTED', U.rohan, hoursAgo(5), U.rohan, hoursAgo(5)],
  ];
}

let passwordHashes;

export async function seed({ reset = false, silent = false } = {}) {
  const now = Date.now();
  passwordHashes ??= Promise.all([bcrypt.hash('Prof@1234', 10), bcrypt.hash('Student@1234', 10)]);
  const [profHash, studentHash] = await passwordHashes;

  await withTransaction(async (client) => {
    if (reset) {
      await client.query('TRUNCATE submissions, assignment_groups, assignments, group_members, groups, users CASCADE');
    }

    await client.query(
      `INSERT INTO users (id, full_name, email, password_hash, role)
       VALUES ($1, 'Dr. Priya Nair', 'prof@joineazy.edu', $2, 'ADMIN')
       ON CONFLICT DO NOTHING`,
      [U.prof, profHash],
    );

    for (const [userId, name, email, code] of students) {
      await client.query(
        `INSERT INTO users (id, full_name, email, student_code, password_hash, role)
         VALUES ($1, $2, $3, $4, $5, 'STUDENT')
         ON CONFLICT DO NOTHING`,
        [userId, name, email, code, studentHash],
      );
    }

    for (const [groupId, name, createdBy, members] of groups) {
      await client.query(
        'INSERT INTO groups (id, name, created_by) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
        [groupId, name, createdBy],
      );
      for (const [userId, role] of members) {
        await client.query(
          'INSERT INTO group_members (group_id, user_id, member_role) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
          [groupId, userId, role],
        );
      }
    }

    for (const a of buildAssignments(now)) {
      await client.query(
        `INSERT INTO assignments (id, title, description, onedrive_url, due_date, target_type, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT DO NOTHING`,
        [a.id, a.title, a.description, a.url, a.due, a.target, U.prof],
      );
      for (const groupId of a.groups ?? []) {
        await client.query(
          'INSERT INTO assignment_groups (assignment_id, group_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [a.id, groupId],
        );
      }
    }

    for (const row of buildSubmissions(now)) {
      await client.query(
        `INSERT INTO submissions
           (assignment_id, group_id, status, acknowledged_by, acknowledged_at, confirmed_by, confirmed_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT DO NOTHING`,
        row,
      );
    }
  });

  if (!silent) console.log(reset ? 'database reset and seeded' : 'seed data ensured');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  seed({ reset: process.argv.includes('--reset') })
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
