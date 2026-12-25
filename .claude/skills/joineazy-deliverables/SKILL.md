---
name: joineazy-deliverables
description: Use when writing Dockerfiles, docker-compose.yml, Vercel deployment configs, structuring git commits, running final Playwright QA, or writing README.md and submission artifacts for Joineazy.
---

# Joineazy Deliverables, Docker & Documentation

## Docker
- `db`: `postgres:16-alpine`, volume `pgdata`, healthcheck `pg_isready -U postgres -d joineazy`, host port `5433:5432`; `db-init/` creates `joineazy_test`.
- `backend`: multi-stage `node:22-alpine`, `depends_on: db: condition: service_healthy`, runs migrate + seed, then serves on `5000`.
- `frontend`: multi-stage Vite build served by `nginx:alpine` on `3000`; `nginx.conf` has `try_files $uri $uri/ /index.html;` and proxies `/api` to `backend:5000`.

## Environment
- `backend/.env.example`: `PORT`, `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS`, `NODE_ENV`.
- `frontend/.env.example`: `VITE_API_URL` (defaults to `/api`).
- SSL for `DATABASE_URL` when `NODE_ENV=production` (Neon).

## Deployment
- Frontend: Vercel project rooted at `frontend/`, `vercel.json` rewrites non-asset routes to `/index.html`.
- API: Vercel project rooted at `backend/`, `api/index.js` exports the Express app; Neon Postgres migrated + seeded from local.
- Login shows a banner if the API takes > 3 s.
- Ask the user before creating the GitHub repo, pushing, or deploying.

## Commits (one per task)
1. `chore: initialize monorepo structure, configs, and docker compose`
2. `feat(db): add postgresql migrations and idempotent seed script`
3. `feat(auth): implement jwt authentication and rbac middleware`
4. `feat(groups): add group creation and student member management api`
5. `feat(assignments): add assignment crud, targeting, and two-step submission api`
6. `feat(analytics): add group-wise and student-wise progress endpoints`
7. `feat(ui): build design system, auth screens, and role-based layouts`
8. `chore(deploy): add vercel configs for web and api`
9. `feat(ui): implement student group workspace and two-step submission modal`
10. `feat(ui): implement professor dashboard, assignment manager, and analytics charts`
11. `build(docker): containerize backend and frontend` + `test: add api integration checks and playwright e2e verification`
12. `docs: add comprehensive readme with er diagram, architecture, and deployment guide`

## README sections
1. Overview & live demo (Vercel URL, `/api/health` URL, demo credentials).
2. Architecture (Mermaid `flowchart LR` + two-step sequence diagram).
3. Database schema (Mermaid `erDiagram`, keys, unique constraints, cardinalities).
4. API reference.
5. Setup & run (Docker Compose and manual).
6. Key design & deployment decisions (one group per student per course, leader-only sign-off, server-enforced two-step, service-layer RBAC/IDOR, Vercel + Neon split).

## Final gate
- `docker compose down -v && docker compose up --build` boots clean.
- Playwright passes both roles at desktop and mobile with zero console errors.
- Live smoke test on the Vercel URL.
- `AryaShah-Round2.pdf` (not committed) with GitHub, demo video and live links.
