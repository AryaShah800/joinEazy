---
name: joineazy-api-standards
description: Use when building, modifying, or reviewing Express routes, PostgreSQL migrations/queries, JWT authentication, RBAC middleware, Zod validators, analytics queries, or seed scripts in backend/.
---

# Joineazy Backend & API Standards

## Architecture Boundaries
`backend/src/` layers:
- `config/` — env validation (zod), `pg` Pool, `query`, `withTransaction(fn)`.
- `db/` — `migrate.js`, `seed.js`, numbered SQL in `db/migrations/`.
- `middleware/` — `authenticate.js`, `requireRole.js`, `validate.js`, `errorHandler.js`.
- `validators/` — Zod schemas.
- `repositories/` — parameterized SQL only (`$1, $2`). Never interpolate user input.
- `services/` — business rules, transactions, ownership (IDOR) checks.
- `controllers/` — call services, return JSON. No SQL.
- `routes/` — mounted under `/api`.

## Auth, RBAC & IDOR
- bcryptjs, 10 rounds. JWT HS256, `expiresIn: '24h'`, payload `{ sub, role, email }`.
- `authenticate`: Bearer token; missing/expired/invalid → 401. `requireRole(...roles)` → 403.
- Courses: a professor reaches only courses they teach (404 otherwise); a student only courses they are enrolled in (403 otherwise). Students enrol themselves.
- Group member addition: requester must be a member of the group (403). Target must be an enrolled student (404 unknown, 400 professor, 409 not enrolled or already grouped in this course).
- Member removal: leader removes others; anyone can leave; a departing leader hands leadership to the longest-standing member; the last member may leave only if the group has no submissions (else 409).
- Group submission: leader only (403 for members, 409 without a group). Individual submission: any enrolled student, for themselves. Invisible assignment → 404. Acknowledge on SUBMITTED → 409. Confirm requires the requester's own ACKNOWLEDGED row (else 409); confirm on SUBMITTED → 200 idempotent.
- Assignments: the course's professor only. `SPECIFIC_GROUPS` requires `groupIds` from the same course; individual work is always `ALL`. `submissionType` is locked once a submission exists (409).

## REST API (prefix `/api`)
- `GET /health` — public
- `POST /auth/register`, `/auth/login`, `/auth/google` — public — `{ token, user, redirectTo }`; `GET /auth/me` — any
- `GET /courses` — student: `{ courses, available }` with progress; professor: `{ courses, studentCount }` with submission counts
- `POST /courses` — ADMIN; `POST /courses/:courseId/enroll` — STUDENT
- `GET /courses/:courseId` — student: group, totals, assignments; professor: KPIs, submissions, group and student matrices
- `GET /courses/:courseId/groups` — ADMIN; `POST /courses/:courseId/groups` — STUDENT
- `POST /groups/:groupId/members`, `DELETE /groups/:groupId/members/:userId` — STUDENT
- `POST /assignments`, `PATCH|DELETE /assignments/:id` — ADMIN
- `GET /assignments/:id` — student: assignment page; professor: submissions, optional `?status=`
- `POST /assignments/:id/submission/acknowledge`, `/confirm { notes? }` — STUDENT

## Error Format
```json
{ "error": { "code": "CONFLICT", "message": "Student is already a member of this group.", "details": {} } }
```
Map in `errorHandler.js`: `23505` → 409, `23503`/`22P02`/`23514` → 400, Zod → 400 with field details.

## Seed (`npm run seed`, `--reset` to wipe first)
Idempotent (`ON CONFLICT DO NOTHING`, fixed UUIDs). `--refresh-dates` moves only the demo deadlines; never use `--reset` on production.
- Professors `prof@joineazy.edu` (CS301, CS340) and `prof.menon@joineazy.edu` (DS210, HU105) / `Prof@1234`.
- Students `aarav`, `diya`, `kabir`, `meera`, `rohan`, `ananya` `@joineazy.edu` (`ST-101`…`ST-106`) / `Student@1234`. Aarav leads Alpha Builders in CS301 and is a member of Query Crew in CS340. Ananya has no group.
