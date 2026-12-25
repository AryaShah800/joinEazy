# Joineazy — Student, Group & Assignment Management System

## Mission
Role-based full-stack app for Joineazy Task 1.
- **Students** register/log in, form a group, add peers by email or student ID, view assigned work, open OneDrive links, confirm submissions via two-step verification, and track group progress visually.
- **Professors (Admins)** create/edit/view assignments with OneDrive links, target all students or specific groups, track group-wise and student-wise confirmations, and view completion analytics.

## Stack
- **Frontend (`frontend/`):** React 19 (Vite) + TypeScript + Tailwind CSS v4 + shadcn/ui (Radix) + Lucide + Recharts + React Router + TanStack Query.
- **Backend (`backend/`):** Node 22 (ESM) + Express 5 + PostgreSQL (`pg` Pool, raw parameterized SQL migrations, idempotent seed) + Zod + `bcryptjs` + `jsonwebtoken` + `helmet` + `cors` + `express-rate-limit`. Tests: Vitest + supertest against a real Postgres test DB.
- **Containers:** root `docker-compose.yml` with `postgres:16-alpine` (host port **5433** — the machine's own PostgreSQL owns 5432), `backend` (node:22-alpine), `frontend` (`nginx:alpine`).
- **Deployment:** frontend on Vercel; API on Vercel (Express function) with Neon PostgreSQL.

## Canonical PostgreSQL Schema
1. `users` — `id` UUID PK, `full_name`, `email` UNIQUE (stored lowercase, CHECK `email = lower(email)`), `student_code` UNIQUE nullable (stored uppercase), `password_hash`, `google_id` UNIQUE nullable (migration 002), `role` CHECK IN (`STUDENT`,`ADMIN`), `created_at`. CHECK: `role = 'ADMIN' OR student_code IS NOT NULL`.
2. `groups` — `id`, `name` (unique ignoring case), `created_by` → users RESTRICT, `created_at`.
3. `group_members` — PK (`group_id`,`user_id`), `member_role` CHECK IN (`LEADER`,`MEMBER`), `joined_at`. **UNIQUE (`user_id`)**: a student belongs to at most one group. Partial unique index: one `LEADER` per group.
4. `assignments` — `id`, `title`, `description`, `onedrive_url` (CHECK starts with `https://`), `due_date` TIMESTAMPTZ, `target_type` CHECK IN (`ALL`,`SPECIFIC_GROUPS`), `created_by`, `created_at`, `updated_at`.
5. `assignment_groups` — PK (`assignment_id`,`group_id`), both CASCADE.
6. `submissions` — `id`, `assignment_id`, `group_id` (CASCADE), `status` CHECK IN (`ACKNOWLEDGED`,`SUBMITTED`), `acknowledged_by`, `acknowledged_at`, `confirmed_by` nullable, `confirmed_at` nullable, `notes`, **UNIQUE (`assignment_id`,`group_id`)**. CHECK: SUBMITTED ⇔ confirmed fields set.

Indexes: `assignment_groups(group_id)`, `submissions(group_id)`, `assignments(due_date)`. No separate `submissions(assignment_id)` index — the UNIQUE's leading column covers it.

## Core Behavioral Rules
- **Two-step submission, enforced by the API:**
  - Step 1 `POST /api/assignments/:id/submission/acknowledge` — "Yes, I have submitted our work to OneDrive". Records `acknowledged_by/at`, status `ACKNOWLEDGED`.
  - Step 2 `POST /api/assignments/:id/submission/confirm { notes? }` — only the student who acknowledged can confirm; sets `SUBMITTED`, `confirmed_by/at`. Repeat confirm is idempotent (200). Confirm without acknowledge → 409.
  - The server derives the student's group; clients never send `groupId` for submissions.
  - Submitting after the due date is allowed and flagged **Late**.
- **Targeting:** `ALL` applies to every group (evaluated live, so new groups get it too); ungrouped students still see `ALL` work with a prompt to create/join a group before confirming. `SPECIFIC_GROUPS` applies only to rows in `assignment_groups`. Analytics count only currently targeted groups.
- **Registration:** public sign-up creates `STUDENT` only. Professors are seeded.
- **Professor analytics:** group-wise (status, confirming member, timestamp) and student-wise (group membership + status per assignment, "No group" for ungrouped) views, plus Recharts: completion by assignment + submitted vs pending.
- **Demo:** login screen has "Demo Professor" / "Demo Student" buttons that fill seeded credentials.

## UI & Visual Direction
- Crisp academic workspace inspired by Linear/Notion.
- `slate-50` page, white cards with `slate-200` borders, `indigo-600` primary actions, `emerald-600` submitted, `amber-500` pending/due-soon, `rose-600` overdue. No purple gradients or neon.
- `Inter` for UI copy; `JetBrains Mono` for student IDs, ratios (`3/4`), timestamps.
- Role badge in sidebar, skeleton loaders, actionable empty states, toasts, mobile drawer, inline validation errors.

## Coding & Verification Rules
- Clean, modular code; comments only for non-obvious invariants.
- Validate env at startup and fail fast.
- Done means: API tests green against PostgreSQL, `npm run build` clean, Playwright green at 1440x900 and 390x844 with zero console errors.
