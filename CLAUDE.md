# Joineazy — Student, Group & Assignment Management System

## Mission
Role-based full-stack app for Joineazy, now at Task 2 (courses, individual and group work, polished UI).
- **Students** register/log in, enrol in courses, form one group per course, open OneDrive links, sign off individual work themselves and group work through their leader, and track progress visually.
- **Professors (Admins)** see only the courses they teach, create/edit/view assignments (individual or group), filter submissions by status, and view per-course analytics.

## Stack
- **Frontend (`frontend/`):** React 19 (Vite) + TypeScript + Tailwind CSS v4 + shadcn/ui (Radix) + Lucide + Recharts + React Router + TanStack Query.
- **Backend (`backend/`):** Node 22 (ESM) + Express 5 + PostgreSQL (`pg` Pool, raw parameterized SQL migrations, idempotent seed) + Zod + `bcryptjs` + `jsonwebtoken` + `helmet` + `cors` + `express-rate-limit`. Tests: Vitest + supertest against a real Postgres test DB.
- **Containers:** root `docker-compose.yml` with `postgres:16-alpine` (host port **5433** — the machine's own PostgreSQL owns 5432), `backend` (node:22-alpine), `frontend` (`nginx:alpine`).
- **Deployment:** frontend on Vercel; API on Vercel (Express function) with Neon PostgreSQL.

## Canonical PostgreSQL Schema
1. `users` — `id` UUID PK, `full_name`, `email` UNIQUE lowercase, `student_code` UNIQUE nullable uppercase, `password_hash`, `google_id` UNIQUE nullable, `role` CHECK IN (`STUDENT`,`ADMIN`), `created_at`. CHECK: `role = 'ADMIN' OR student_code IS NOT NULL`.
2. `courses` — `id`, `code` UNIQUE uppercase, `title`, `description`, `professor_id` → users RESTRICT, `created_at`.
3. `enrollments` — PK (`course_id`,`student_id`), `enrolled_at`.
4. `groups` — `id`, `course_id`, `name` (unique per course, ignoring case), `created_by`, `created_at`. UNIQUE (`id`,`course_id`).
5. `group_members` — PK (`group_id`,`user_id`), `course_id`, `member_role` CHECK IN (`LEADER`,`MEMBER`), `joined_at`. **UNIQUE (`course_id`,`user_id`)**: one group per student per course. Composite FKs to `groups(id, course_id)` and `enrollments`. One `LEADER` per group.
6. `assignments` — `id`, `course_id`, `submission_type` CHECK IN (`INDIVIDUAL`,`GROUP`), `title`, `description`, `onedrive_url` (`https://`), `due_date`, `target_type` CHECK IN (`ALL`,`SPECIFIC_GROUPS`), `created_by`, timestamps. CHECK: individual work targets `ALL`.
7. `assignment_groups` — PK (`assignment_id`,`group_id`), `course_id`; composite FKs keep both sides in one course.
8. `submissions` — `id`, `assignment_id`, `group_id` or `student_id` (exactly one), `status` CHECK IN (`ACKNOWLEDGED`,`SUBMITTED`), `acknowledged_by/at`, `confirmed_by/at` nullable, `notes`. UNIQUE per (`assignment_id`,`group_id`) and (`assignment_id`,`student_id`). CHECK: SUBMITTED ⇔ confirmed fields set.

## Core Behavioral Rules
- **Two-step submission, enforced by the API:** `POST /api/assignments/:id/submission/acknowledge`, then `.../confirm { notes? }`. Confirm without acknowledge → 409. Repeat confirm is idempotent (200).
  - **Group work:** only the group's `LEADER` may do either step (403 for members); the result shows for every member. A new leader redoes step 1.
  - **Individual work:** each enrolled student signs off their own.
  - The server derives the student's group; clients never send `groupId` for submissions.
  - Submitting after the due date is allowed and flagged **Late**.
- **Targeting:** `ALL` is evaluated live. Group + `ALL` = every group in the course; ungrouped students see it with a prompt to form a group. `SPECIFIC_GROUPS` = rows in `assignment_groups`. Individual = every enrolled student. `submission_type` is locked once a submission exists.
- **Access:** professors reach only courses they teach; students only courses they are enrolled in. Students enrol themselves.
- **Registration:** public sign-up creates `STUDENT` only. Professors are seeded.
- **Demo:** login screen has "Demo professor" / "Demo student" buttons that fill seeded credentials.
- **Production data:** never seed with `--reset`; use `--refresh-dates` to move the demo deadlines.

## UI & Visual Direction
- Crisp academic workspace inspired by Linear/Notion.
- `slate-50` page, white cards with `slate-200` borders, `indigo-600` primary actions, `emerald-600` submitted, `amber-500` pending/due-soon, `rose-600` overdue. No purple gradients or neon.
- `Inter` for UI copy; `JetBrains Mono` for student IDs, ratios (`3/4`), timestamps.
- Role badge in sidebar, skeleton loaders, actionable empty states, toasts, mobile drawer, inline validation errors.

## Coding & Verification Rules
- Clean, modular code; comments only for non-obvious invariants.
- Validate env at startup and fail fast.
- Done means: API tests green against PostgreSQL, `npm run build` clean, Playwright green at 1440x900 and 390x844 with zero console errors.
