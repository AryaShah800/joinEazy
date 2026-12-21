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
- Group member addition: requester must be a member of the group (403). Target found by case-insensitive email or uppercase student_code (404 if none). Target is ADMIN → 400. Target is the requester or already in this group → 409. Target already in another group → 409.
- Member removal: leader removes others; anyone can leave; a departing leader hands leadership to the longest-standing member; the last member may leave only if the group has no submissions (else 409).
- Submission: requester must be STUDENT and in a group (409 "join a group first"). Assignment must be visible to the requester's group (else 404). Acknowledge on SUBMITTED → 409. Confirm requires the requester's own ACKNOWLEDGED row (else 409); confirm on SUBMITTED → 200 idempotent.
- Assignments: ADMIN only. `onedrive_url` must be `https://`. `SPECIFIC_GROUPS` requires non-empty existing `groupIds`; replace `assignment_groups` atomically.

## REST API (prefix `/api`)
- `GET /health` — public — `{ status: "ok", db: "connected" }`
- `POST /auth/register` — public — creates STUDENT, returns `{ token, user }`
- `POST /auth/login` — public — `{ token, user }`
- `GET /auth/me` — any
- `GET /groups` — student: own group (0–1 item); admin: all groups with members
- `POST /groups` — STUDENT — create group, creator is LEADER (transaction)
- `POST /groups/:groupId/members` — STUDENT — `{ identifier }`
- `DELETE /groups/:groupId/members/:userId` — STUDENT
- `GET /assignments` — student: visible assignments with group status; admin: all with counts
- `GET /assignments/:id` — ADMIN — with per-group status
- `POST /assignments`, `PATCH /assignments/:id`, `DELETE /assignments/:id` — ADMIN
- `POST /assignments/:id/submission/acknowledge` — STUDENT
- `POST /assignments/:id/submission/confirm` — STUDENT — `{ notes? }`
- `GET /analytics/student-progress` — STUDENT
- `GET /analytics/admin-overview` — ADMIN — KPIs, completion by assignment, status breakdown, group matrix, student matrix

## Error Format
```json
{ "error": { "code": "CONFLICT", "message": "Student is already a member of this group.", "details": {} } }
```
Map in `errorHandler.js`: `23505` → 409, `23503`/`22P02`/`23514` → 400, Zod → 400 with field details.

## Seed (`npm run seed`, `--reset` to wipe first)
Idempotent (`ON CONFLICT DO NOTHING`, fixed UUIDs):
- Professor `prof@joineazy.edu` / `Prof@1234`.
- Students `aarav`, `diya`, `kabir`, `meera`, `rohan`, `ananya` `@joineazy.edu` (`ST-101`…`ST-106`), password `Student@1234`.
- Groups Alpha Builders (Aarav leader, Diya), Cloud Nine (Kabir leader, Meera), Data Forge (Rohan leader). Ananya (`ST-106`) ungrouped.
- 4 assignments: 3 `ALL`, 1 `SPECIFIC_GROUPS`; past and upcoming due dates; `https://1drv.ms/...` links; partial submissions.
