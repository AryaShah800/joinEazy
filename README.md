# Joineazy — Courses, Groups & Assignments

A role-based full-stack app for course work. **Students** see their courses as cards, open the assignments in each one,
and submit their work: individually, or through their group's leader. **Professors** see the courses they teach, how
many students each has, and who has submitted.

![A group leader acknowledges the upload, then confirms the submission for the whole group](docs/screenshots/leader-sign-off.gif)

> Built as a task submission for Joineazy (Round 2); not an official Joineazy product.

| | |
|---|---|
| **Live app** | https://joineazy-seven.vercel.app |
| **Live API health** | https://joineazy-api-sigma.vercel.app/api/health |
| **Stack** | React 19 · Vite · TypeScript · Tailwind CSS v4 · Radix · Recharts · TanStack Query — Node 22 · Express 5 · PostgreSQL (Neon) · Zod · JWT |

### Demo accounts

The landing page and the login page have **Demo student** and **Demo professor** buttons that sign in with one click.

| Role | Email | Password |
|---|---|---|
| Professor (CS301, CS340) | `prof@joineazy.edu` | `Prof@1234` |
| Professor (DS210, HU105) | `prof.menon@joineazy.edu` | `Prof@1234` |
| Student: leads a group in CS301 and DS210, a member in CS340 | `aarav@joineazy.edu` | `Student@1234` |
| Student: leads Aarav's group in CS340 | `diya@joineazy.edu` | `Student@1234` |
| Other students | `kabir@`, `meera@`, `rohan@`, `ananya@joineazy.edu` | `Student@1234` |

**To see the leader rule:** sign in as Aarav and open *Query Optimization Lab* in CS340. Aarav is a member there, so the
page has no confirm button. Sign in as Diya in another browser and confirm it, and Aarav's page updates by itself.

---

## Features

**Landing page**
- Says what Joineazy does, shows the three submission steps and a real screen for each role, and opens either demo account
  in one click. Signed-in users go straight to their dashboard.

**Students**
- A dashboard of enrolled courses. Each card shows progress, your group and the next deadline. Other courses can be
  joined from the same page.
- A course page with its assignments split into *To do* and *Submitted*, and a tab for your group in that course.
- An assignment page with the title, description, deadline, **Individual** or **Group** label, a progress bar and both
  submission steps. The OneDrive folder opens from step 1.
- **Individual work:** each student acknowledges the upload, then confirms. **Group work:** only the group's leader can,
  and the result shows for every member. Late submissions are allowed and marked **Late**.

**Professors**
- A dashboard of the courses they teach, with student, group and assignment counts and submission status.
- A course page with completion charts, work that needs attention, and tracking tables by group and by student.
- Create, edit and delete assignments, for everyone or for chosen groups.
- Filter an assignment's submissions by status: overdue, awaiting confirmation, pending or submitted.

| Landing page | Login |
|---|---|
| ![Landing page](docs/screenshots/landing.png) | ![Login page](docs/screenshots/login.png) |

| Student | Professor |
|---|---|
| ![Student dashboard](docs/screenshots/student-dashboard.png) | ![Professor dashboard](docs/screenshots/professor-dashboard.png) |
| ![Student course page](docs/screenshots/student-course.png) | ![Professor course page](docs/screenshots/professor-course.png) |
| ![Assignment page as a group member](docs/screenshots/student-assignment-member.png) | ![Submissions filtered by status](docs/screenshots/professor-assignment.png) |

![Tracking table: every group and every assignment in one view](docs/screenshots/professor-tracking.png)

<p>
  <img src="docs/screenshots/mobile-student.png" width="24%" alt="Student dashboard on a phone">
  <img src="docs/screenshots/mobile-assignment.png" width="24%" alt="Assignment page on a phone">
  <img src="docs/screenshots/mobile-professor.png" width="24%" alt="Professor dashboard on a phone">
</p>

---

## UI/UX choices and why

| Choice | Why |
|---|---|
| **A landing page before the login**, with the demo buttons in the first screen. | A new visitor learns what the app does and can try either role without typing anything. |
| **Login and register are one short form each**, with nothing beside them. | There is one thing to do on the page, and both fit on a phone or a small laptop. |
| **Courses first, then assignments.** The sidebar lists your courses on every page. | Students think in courses, not in one long list. Any course is one click away. |
| **One colour per status, everywhere:** green submitted, indigo awaiting confirmation, amber pending, red overdue. | You learn it once and can read any card, chart or table. An icon and a label always go with it, so colour is never the only signal. |
| **Segmented progress on the course page**, one block per assignment. | "2 of 5" is easier to act on than 40%, and you can see which kind of work is left. |
| **Two deliberate steps** to submit, *Acknowledge upload* then *Confirm submission*, with a summary before the second. | The files live in OneDrive, so the app can't check them. The pause catches a submission made too early. |
| **The brief comes first, and the OneDrive link sits in step 1.** | It matches the real order: read the task, upload the files, then acknowledge. |
| **The leader rule is written on the page**, not hidden behind a disabled button. | A greyed-out button doesn't say what to do. "Only Diya Sharma, the group leader, can do this" does. |
| **Animation only where something changed:** the bars fill and the checkmark draws. | It confirms the action without slowing anyone down. All of it is off when the device asks for reduced motion. |
| **Skeletons, useful empty states and errors beside the field.** | The page doesn't jump while loading, and every dead end offers the next step. |
| **The professor's course page starts with "Needs attention".** | The useful question is who to follow up with, not only the percentage. |
| **Built for phones too:** drawer menu, single column, tables that scroll with a fixed first column. | Students often check deadlines on a phone. |

---

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    SPA["React SPA<br/>(Vite build)"]
  end
  subgraph Vercel
    WEB["Static hosting<br/>joineazy-seven.vercel.app"]
    API["Express 5 function<br/>joineazy-api-sigma.vercel.app"]
  end
  DB[("Neon PostgreSQL<br/>pooled connection")]

  WEB -- serves --> SPA
  SPA -- "HTTPS + JWT (Bearer)" --> API
  API -- "pg Pool, TLS verify-full" --> DB
```

Locally, `docker compose up` runs the same pieces as three containers: **nginx** serves the built SPA on port 3000
and forwards `/api` to the **Express** container (port 5000), which talks to **Postgres 16** (host port 5433).

The backend is layered so each concern has one home:

```
routes → middleware (authenticate, requireRole, validate[Zod]) → controllers → services (rules, transactions,
authorization) → repositories (parameterized SQL) → pg Pool
```

### Submitting work

The API owns the rules. The client never sends a group; the API finds the student's group in that course and checks that
they lead it.

```mermaid
sequenceDiagram
  actor L as Leader
  actor M as Member
  participant API as Express API
  participant DB as PostgreSQL

  M->>API: POST /assignments/:id/submission/acknowledge
  API-->>M: 403 Only your group leader can confirm this submission
  L->>API: POST /assignments/:id/submission/acknowledge
  API->>DB: lock assignment + group, check leader and targeting
  API->>DB: upsert submission, status = ACKNOWLEDGED
  L->>API: POST /assignments/:id/submission/confirm { notes? }
  API->>DB: status = SUBMITTED, confirmed_by = leader
  M->>API: GET /assignments/:id (every 10 s while waiting)
  API-->>M: SUBMITTED
  Note over API: Confirm without acknowledge gives 409.<br/>Repeating a confirm is safe.<br/>Individual work: the same steps, per student.
```

### Frontend structure

```
src/
  pages/        One file per route: LandingPage, auth/, student/, professor/
  features/     Feature parts with their queries: student/ (GroupPanel, SignOffSteps, SubmitDialog…), professor/ (charts, TrackingPanel…)
  components/   Shared: layout/AppShell, status (badges, progress, checkmark), PageState, ui/ (button, dialog, field…)
  auth/         Session provider, route guards, redirect after sign-in
  lib/          API client, types, formatting
```

A page loads its data through one query hook and passes it down. After any change, the affected queries refetch, so the
cards, progress bars and sidebar always agree.

---

## Database schema

```mermaid
erDiagram
  users ||--o{ courses : "teaches (professor)"
  users ||--o{ enrollments : "enrols (student)"
  courses ||--o{ enrollments : has
  courses ||--o{ groups : has
  courses ||--o{ assignments : has
  groups ||--|{ group_members : has
  enrollments ||--o| group_members : "at most one group per course"
  assignments ||--o{ assignment_groups : "targets (SPECIFIC_GROUPS)"
  groups ||--o{ assignment_groups : "is targeted by"
  assignments ||--o{ submissions : receives
  groups |o--o{ submissions : "group work"
  users |o--o{ submissions : "individual work"

  users {
    uuid id PK
    text full_name
    text email UK
    text student_code UK "null for professors"
    text password_hash "bcrypt"
    text role "STUDENT | ADMIN"
  }
  courses {
    uuid id PK
    text code UK
    text title
    uuid professor_id FK
  }
  enrollments {
    uuid course_id PK, FK
    uuid student_id PK, FK
  }
  groups {
    uuid id PK
    uuid course_id FK
    text name "unique per course"
    uuid created_by FK
  }
  group_members {
    uuid group_id PK, FK
    uuid user_id PK, FK
    uuid course_id FK "UNIQUE (course_id, user_id)"
    text member_role "LEADER | MEMBER"
  }
  assignments {
    uuid id PK
    uuid course_id FK
    text submission_type "INDIVIDUAL | GROUP"
    text title
    text onedrive_url
    timestamptz due_date
    text target_type "ALL | SPECIFIC_GROUPS"
  }
  assignment_groups {
    uuid assignment_id PK, FK
    uuid group_id PK, FK
    uuid course_id FK
  }
  submissions {
    uuid id PK
    uuid assignment_id FK
    uuid group_id FK "group work, or null"
    uuid student_id FK "individual work, or null"
    text status "ACKNOWLEDGED | SUBMITTED"
    uuid acknowledged_by FK
    uuid confirmed_by FK
    text notes
  }
```

**Why one `users` table instead of `students` and `professors`?** Both sign in the same way, so one table keeps login,
sessions and unique emails in one place. The `role` column separates them, and a check requires every student to have a
student ID.

Rules the database enforces itself, not just the code:
- `UNIQUE (course_id, user_id)` on `group_members`: one group per student in each course.
- Composite foreign keys: a member must be enrolled in the group's course, and an assignment can only target groups from
  its own course.
- One leader per group (partial unique index).
- A submission belongs to exactly one group or one student, and only once per assignment.
- `SUBMITTED` exactly when `confirmed_by` and `confirmed_at` are set.
- Individual work always goes to everyone enrolled.

Migrations are plain SQL in `backend/src/db/migrations/`, applied once each in a transaction and recorded in
`schema_migrations`. `003_courses.sql` upgrades a Round 1 database in place: existing groups, assignments and submissions
move into CS301, and a test covers that upgrade. The seed only adds what's missing; `--refresh-dates` moves the demo
deadlines, and `--reset` empties the tables first (local use only).

---

## API reference

Base URL: `/api`. All bodies are JSON. Authenticated routes take `Authorization: Bearer <token>` (HS256 JWT, 24 h).
Errors have the shape `{ "error": { "code", "message", "details?" } }`; validation errors return `400` with
per-field `details`.

| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/health` | public | `{ status, db }`; `503` if the database is unreachable |
| POST | `/auth/register` | public | Create a **student** `{ fullName, email, studentCode, password }` → `{ token, user, redirectTo }` |
| POST | `/auth/login` | public | `{ email, password }` → `{ token, user, redirectTo }` |
| POST | `/auth/google` | public | Optional Google sign-in for students (only when a client ID is configured) |
| POST | `/auth/logout` | any | `204`; the token stops working right away |
| GET | `/auth/me` | any | Current user |
| GET | `/courses` | any | Student: `{ courses, available }` with progress. Professor: `{ courses, studentCount }` with submission status |
| POST | `/courses` | professor | `{ code, title, description? }` |
| GET | `/courses/:courseId` | any | Student: group, totals and assignments. Professor: counts, status breakdown, submissions, tracking tables |
| POST | `/courses/:courseId/enroll` | student | Join a course |
| GET | `/courses/:courseId/groups` | professor | The course's groups with members |
| POST | `/courses/:courseId/groups` | student | Create a group `{ name }`; you become its leader |
| POST | `/groups/:groupId/members` | student (member) | Add `{ identifier }` (email or student ID) |
| DELETE | `/groups/:groupId/members/:userId` | student | Leave, or remove a member (leader only) |
| POST | `/assignments` | professor | `{ courseId, submissionType, title, description, onedriveUrl, dueDate, targetType, groupIds? }` |
| GET | `/assignments/:id` | any | Student: the assignment with their submission. Professor: every submission, filtered with `?status=` |
| PATCH | `/assignments/:id` | professor | Any subset of the fields. The submission type is locked once someone has started submitting |
| DELETE | `/assignments/:id` | professor | `204`; removes its submissions too |
| POST | `/assignments/:id/submission/acknowledge` | student | Step 1. Group work: leader only, otherwise `403` |
| POST | `/assignments/:id/submission/confirm` | student | Step 2 `{ notes? }`. `409` without step 1 |

Status values: `SUBMITTED`, `ACKNOWLEDGED` (step 1 done), `PENDING`, `OVERDUE` (past due, not started),
`NO_GROUP` (student not in a group), `NOT_ASSIGNED` (work for other groups, or that the
group submitted before this student joined). `isLate` marks work confirmed, or still awaiting confirmation, after the deadline.

---

## Running it

### With Docker (one command)

```bash
docker compose up --build
```

- App: http://localhost:3000 (sign in with the demo buttons)
- API: http://localhost:5000/api/health
- Postgres: `localhost:5433` (`postgres` / `postgres`, database `joineazy`) — 5433 so a local Postgres on 5432 is
  untouched.

The API container migrates and seeds on start. A local-only JWT secret is built in; set `JWT_SECRET` in your
environment to override it. `docker compose down -v` wipes the data.

### Manually

Requires Node 22 and a PostgreSQL database (the compose `db` service works: `docker compose up -d db`).

```bash
# API
cd backend
cp .env.example .env          # set DATABASE_URL and a JWT_SECRET of 32+ characters
npm install
npm run setup                 # migrate + seed
npm run dev                   # http://localhost:5000

# Web (second terminal)
cd frontend
npm install
npm run dev                   # http://localhost:5173, proxies /api to :5000
```

The API validates its environment at startup and exits with a readable message if anything is missing or malformed.

### Tests

```bash
cd backend && npm test        # 109 Vitest + supertest tests against a real Postgres (joineazy_test_1…4)
cd frontend && npm run test:e2e   # 74 Playwright tests (37 at 1440×900, 37 at 390×844) against the Docker stack
```

The e2e suite reseeds the database before every test and fails any test whose page logs a console error, except a
request the test deliberately makes fail (e.g. adding an unknown student ID). Set `E2E_BASE_URL` to run against the
Vite dev server instead.

---

## Design and deployment decisions

- **One group per student per course, enforced in the schema.** The API can always tell which group a student is in, so it
  never trusts a group ID from the client.
- **The leader rule is enforced by the API, not only the UI.** A member calling the endpoint directly gets `403`. If
  leadership changes between the steps, the new leader starts again at step 1.
- **Professors only reach their own courses.** Another professor's course returns `404`, so its existence isn't revealed.
- **Authorization lives in the service layer.** Route middleware checks the role; services check ownership (does
  this professor teach the course? does this student lead the group?), which prevents IDOR-style access by ID guessing.
- **Targeting is evaluated live.** `ALL` assignments are not copied per group, so groups formed later get them
  automatically; analytics count only currently targeted groups.
- **Concurrency.** Submission writes lock the assignment and the group in a fixed order with shared locks;
  timestamps use `clock_timestamp()`; analytics read from one `REPEATABLE READ` snapshot so the numbers agree.
- **JIT is off for these queries.** On freshly loaded tables Postgres overestimated the dashboard joins and spent up to five
  seconds compiling a query that reads 17 rows. Without JIT it takes about 20 ms.
- **Security basics.** bcrypt (with a constant-time dummy hash for unknown users), passwords capped at bcrypt's
  72-byte limit, Helmet headers, a CORS allowlist, rate-limited auth routes, a stop after 10 wrong passwords
  per account and address, sign-out that revokes the token, request size limits, and parameterized
  SQL everywhere.
- **Vercel + Neon.** The SPA and the Express API are two Vercel projects. The API runs as a Vercel function using
  Neon's **pooled** connection string through `pg`, with `attachDatabasePool` so idle connections close cleanly when
  an instance is suspended; migrations use the direct (unpooled) URL. TLS is pinned to `verify-full`.
- **Raw SQL over an ORM.** The analytics (targeting CTE, per-cell status) are clearer and faster as SQL, and the schema
  constraints are the real source of truth.

## Repository layout

```
backend/    Express API: src/{config,db,middleware,validators,repositories,services,controllers,routes}, tests/, api/ (Vercel entry)
frontend/   React app: src/{pages,features,components,auth,lib,hooks}, e2e/ (Playwright), nginx.conf
db-init/    Creates the test database inside the Postgres container
docker-compose.yml
```
