# Joineazy — Student, Group & Assignment Management

A role-based full-stack app for running group assignments. **Students** form a group, add classmates by email or
student ID, open each assignment's OneDrive folder, and confirm their group's submission in two deliberate steps.
**Professors** publish assignments to every student or to chosen groups and track, group by group and student by
student, who has confirmed what.

> Built as a task submission for Joineazy (Task 1); not an official Joineazy product.

| | |
|---|---|
| **Live app** | https://joineazy-seven.vercel.app |
| **Live API health** | https://joineazy-api-sigma.vercel.app/api/health |
| **Stack** | React 19 · Vite · TypeScript · Tailwind CSS v4 · Radix · Recharts · TanStack Query — Node 22 · Express 5 · PostgreSQL (Neon) · Zod · JWT |

### Demo accounts

The login screen has **Demo student** and **Demo professor** buttons that sign in with one click.

| Role | Email | Password |
|---|---|---|
| Professor | `prof@joineazy.edu` | `Prof@1234` |
| Student (leader of Alpha Builders) | `aarav@joineazy.edu` | `Student@1234` |
| Other students | `diya@`, `kabir@`, `meera@`, `rohan@`, `ananya@joineazy.edu` (ST-102 … ST-106) | `Student@1234` |

Ananya (`ST-106`) starts without a group, so you can add her from Aarav's **My group** page. Anyone can register a
new student account; professor accounts are seeded only.

---

## Features

**Students**
- Create a group (you become its leader) or be added by any member, by email or student ID. A student is in at most
  one group.
- See every assignment targeted at their group with its due date, OneDrive link and live status.
- **Two-step submission:** step 1 "Yes, I have submitted our work to OneDrive", step 2 a final confirmation with an
  optional note for the professor. Late confirmations are allowed and flagged **Late**.
- A dashboard with the group's progress across the term (one segment per assignment, coloured by status).
- Students without a group still see work assigned to everyone, with a prompt to join or create a group before they
  can confirm.

**Professors**
- Create, edit and delete assignments with a title, description, OneDrive link, due date, and a target of **all
  students** (including groups formed later) or **specific groups**.
- Overview with completion rate, a Recharts bar chart of completion by assignment, and a submitted-vs-pending
  breakdown.
- Assignment detail with each group's status, who confirmed, when, and their note.
- Tracking matrices: **by group** and **by student** (with "No group" for ungrouped students).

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

### Two-step submission

The server, not the client, owns the flow: the client never sends a `groupId`; the API derives the student's group
from the token.

```mermaid
sequenceDiagram
  actor S as Student
  participant UI as React app
  participant API as Express API
  participant DB as PostgreSQL

  S->>UI: Open assignment, upload to OneDrive
  S->>UI: Tick "Yes, I have submitted our work to OneDrive"
  UI->>API: POST /assignments/:id/submission/acknowledge
  API->>DB: lock assignment + group (shared), check targeting
  API->>DB: upsert submission status=ACKNOWLEDGED, acknowledged_by=S
  API-->>UI: 200 { submission }
  S->>UI: Confirm final submission (+ optional note)
  UI->>API: POST /assignments/:id/submission/confirm
  API->>DB: UPDATE … SET status=SUBMITTED WHERE acknowledged_by=S
  API-->>UI: 200 { submission } (repeat confirm is idempotent)
  Note over API: Confirm without acknowledge → 409.<br/>Only the student who acknowledged can confirm.
```

---

## Database schema

```mermaid
erDiagram
  users ||--o| group_members : "belongs to (at most one group)"
  groups ||--|{ group_members : has
  users ||--o{ groups : creates
  users ||--o{ assignments : creates
  assignments ||--o{ assignment_groups : "targets (SPECIFIC_GROUPS)"
  groups ||--o{ assignment_groups : "is targeted by"
  assignments ||--o{ submissions : receives
  groups ||--o{ submissions : makes
  users ||--o{ submissions : "acknowledges / confirms"

  users {
    uuid id PK
    text full_name
    text email UK "stored lowercase"
    text student_code UK "uppercase, null for professors"
    text password_hash "bcrypt"
    text role "STUDENT | ADMIN"
    timestamptz created_at
  }
  groups {
    uuid id PK
    text name UK "unique ignoring case"
    uuid created_by FK
    timestamptz created_at
  }
  group_members {
    uuid group_id PK, FK
    uuid user_id PK, FK "UNIQUE: one group per student"
    text member_role "LEADER | MEMBER (one leader per group)"
    timestamptz joined_at
  }
  assignments {
    uuid id PK
    text title
    text description
    text onedrive_url "must start with https://"
    timestamptz due_date
    text target_type "ALL | SPECIFIC_GROUPS"
    uuid created_by FK
    timestamptz created_at
    timestamptz updated_at
  }
  assignment_groups {
    uuid assignment_id PK, FK
    uuid group_id PK, FK
  }
  submissions {
    uuid id PK
    uuid assignment_id FK "UNIQUE (assignment_id, group_id)"
    uuid group_id FK
    text status "ACKNOWLEDGED | SUBMITTED"
    uuid acknowledged_by FK
    timestamptz acknowledged_at
    uuid confirmed_by FK "set only when SUBMITTED"
    timestamptz confirmed_at
    text notes "max 500 chars"
  }
```

Invariants enforced by the database itself, not just the code:
- `UNIQUE (group_members.user_id)` — a student belongs to at most one group.
- Partial unique index on `group_members (group_id) WHERE member_role = 'LEADER'` — exactly one leader per group.
- `UNIQUE (submissions.assignment_id, group_id)` — one submission record per group per assignment.
- `CHECK` that `status = 'SUBMITTED'` exactly when `confirmed_by` and `confirmed_at` are set.
- Lowercase emails, uppercase student IDs, professors have no student ID, links must be `https://`.
- Indexes on `assignment_groups(group_id)`, `submissions(group_id)` and `assignments(due_date)`.

Migrations are plain SQL in `backend/src/db/migrations/`, applied once each in a transaction and recorded in
`schema_migrations`. The seed is idempotent (`--reset` truncates first).

---

## API reference

Base URL: `/api`. All bodies are JSON. Authenticated routes take `Authorization: Bearer <token>` (HS256 JWT, 24 h).
Errors have the shape `{ "error": { "code", "message", "details?" } }`; validation errors return `400` with
per-field `details`.

| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/health` | public | `{ status, db }`; `503` if the database is unreachable |
| POST | `/auth/register` | public | Create a **student** `{ fullName, email, studentCode, password }` → `{ token, user }` |
| POST | `/auth/login` | public | `{ email, password }` → `{ token, user }` |
| GET | `/auth/me` | any | Current user |
| GET | `/groups` | any | Student: their group (or `[]`). Professor: every group with members |
| POST | `/groups` | student | Create a group `{ name }`; caller becomes leader. `409` if already in a group |
| POST | `/groups/:groupId/members` | student (member) | Add `{ identifier }` (email or student ID). `404` unknown, `409` already grouped |
| DELETE | `/groups/:groupId/members/:userId` | student | Leave (self) or remove (leader only). Leadership passes on when the leader leaves |
| GET | `/assignments` | any | Professor: all with targeted/submitted counts. Student: `{ group, assignments }` with submission state |
| POST | `/assignments` | professor | `{ title, description, onedriveUrl, dueDate (ISO with offset), targetType, groupIds? }` |
| GET | `/assignments/:id` | professor | `{ assignment, groups }` with each targeted group's status |
| PATCH | `/assignments/:id` | professor | Any subset of the create fields (at least one) |
| DELETE | `/assignments/:id` | professor | `204`; cascades to targets and submissions |
| POST | `/assignments/:id/submission/acknowledge` | student | Step 1. Group derived from the token |
| POST | `/assignments/:id/submission/confirm` | student | Step 2 `{ notes? }`. `409` without step 1; only the acknowledger may confirm |
| GET | `/analytics/student-progress` | student | Group, totals and per-assignment status |
| GET | `/analytics/admin-overview` | professor | KPIs, status breakdown, completion by assignment, group and student matrices |

Status values: `SUBMITTED`, `ACKNOWLEDGED` (step 1 done), `PENDING`, `OVERDUE` (past due, not submitted),
`NO_GROUP` (student not in a group), `NOT_ASSIGNED` (matrix cell for an untargeted group).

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
cd backend && npm test        # 80 Vitest + supertest integration tests against a real Postgres (joineazy_test)
cd frontend && npm run test:e2e   # 24 Playwright tests (12 at 1440×900, 12 at 390×844) against the Docker stack
```

The e2e suite reseeds the database before every test and fails any test whose page logs a console error, except a
request the test deliberately makes fail (e.g. adding an unknown student ID). Set `E2E_BASE_URL` to run against the
Vite dev server instead.

---

## Design and deployment decisions

- **One group per student, enforced in the schema.** `UNIQUE (user_id)` on `group_members` makes "which group is this
  student in?" unambiguous, so the API can derive the group for every submission instead of trusting a `groupId`
  from the client.
- **The two-step submission is enforced by the API, not the UI.** Step 2 is a conditional `UPDATE … WHERE
  acknowledged_by = $user`, so confirming without acknowledging, or confirming someone else's acknowledgement, cannot
  happen even with a hand-crafted request. Repeat confirms are idempotent.
- **Authorization lives in the service layer.** Route middleware checks the role; services check ownership (is this
  student in this group? is this assignment targeted at it?), which prevents IDOR-style access by ID guessing.
- **Targeting is evaluated live.** `ALL` assignments are not copied per group, so groups formed later get them
  automatically; analytics count only currently targeted groups.
- **Concurrency.** Submission writes lock the assignment and the group in a fixed order with shared locks;
  timestamps use `clock_timestamp()`; analytics read from one `REPEATABLE READ` snapshot so the numbers agree.
- **Security basics.** bcrypt (with a constant-time dummy hash for unknown users), passwords capped at bcrypt's
  72-byte limit, Helmet headers, a CORS allowlist, rate-limited auth routes, request size limits, and parameterized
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
