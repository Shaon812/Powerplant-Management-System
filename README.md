# PowerPlant360 — Integrated Power Plant Management System

PowerPlant360 is a role-based, plant-scoped management platform for power plants. It
covers day-to-day operations, maintenance, inventory, procurement, workforce, safety,
documents, reporting and platform administration in one web console.

The repository contains two independently deployable applications:

| App | Stack | Folder |
| --- | --- | --- |
| REST API | Express 5 · TypeScript · Prisma 7 · PostgreSQL · Redis · BullMQ | [`Backend/`](Backend) |
| Web console | Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · TanStack Query 5 | [`Frontend/`](Frontend) |

The API is the security boundary: every protected endpoint authenticates the caller,
checks a `resource:action` permission and scopes data to the plants the user may
access. The console mirrors those rules for navigation and buttons, but never replaces
server-side enforcement.

## Live deployment

- **Web console:** https://powerplantmanagementsystem.vercel.app/
- **REST API:** https://power-plant-management-system.vercel.app/

## Documentation

- [Complete user guide](Guideline/User-Guide.md) — every screen, module and workflow
- [Word version](Guideline/PowerPlant360-User-Guide.docx) for printing or sharing

---

## Table of contents

- [Feature highlights](#feature-highlights)
- [Repository layout](#repository-layout)
- [Quick start (local)](#quick-start-local)
- [Demo accounts](#demo-accounts)
- [Environment variables](#environment-variables)
- [Deploy to Vercel](#deploy-to-vercel)
  - [1. Provision PostgreSQL and Redis](#1-provision-postgresql-and-redis)
  - [2. Deploy the backend](#2-deploy-the-backend)
  - [3. Deploy the frontend](#3-deploy-the-frontend)
  - [4. Background jobs on Vercel](#4-background-jobs-on-vercel)
  - [5. Document storage on Vercel](#5-document-storage-on-vercel)
  - [6. Deployment checklist](#6-deployment-checklist)
- [Architecture](#architecture)
- [Authentication and security](#authentication-and-security)
- [API conventions](#api-conventions)
- [Background jobs](#background-jobs)
- [Performance notes](#performance-notes)
- [Scripts](#scripts)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)

---

## Feature highlights

- **Asset register** — plants, generating units, plant systems, equipment categories,
  equipment hierarchy, criticality and condition history.
- **Operations** — shift definitions, assignments and handover logs; interval
  generation records with verification; planned/forced outages; operational events;
  unit status timeline.
- **Maintenance** — work orders with a guarded lifecycle, tasks, checklists,
  assignments, comments, parts, labour and status history; preventive plans; equipment
  failures; inspections and findings.
- **Inventory** — plant warehouses, global item master, stock balances with optimistic
  versioning, immutable transaction ledger, reservations, goods receipts and goods
  issues.
- **Procurement** — suppliers with contacts and ratings, purchase requisitions,
  purchase orders and receiving status.
- **Workforce** — employees, skills, attendance, leave decisions, training and
  certification expiry tracking.
- **Safety** — incidents, hazards, risk assessments (likelihood × severity), safety
  inspections, corrective actions and permits to work.
- **Documents** — category tree, controlled documents, versions, approval decisions,
  entity links and binary content storage with SHA-256 checksums.
- **Platform** — per-user notifications, global search, system settings, generic
  approval workflows, operational reports and an append-only audit log.
- **Console** — plant switcher, permission-aware navigation, `⌘K` search, notification
  centre, dark mode, responsive layout and a fixed desktop sidebar.
- **Form UX** — roles, plant scope, work-order tasks/checklists, inspection findings,
  goods lines, procurement lines and workflow steps use structured add/remove row
  editors instead of raw JSON.

---

## Repository layout

```
Powerplant-Management-System/
├── Backend/
│   ├── api/index.ts                 Vercel serverless entry point
│   ├── vercel.json                  Vercel build, function and rewrite config
│   ├── src/
│   │   ├── app.ts                   Express app assembly
│   │   ├── server.ts                Local HTTP server + graceful shutdown
│   │   ├── worker.ts                BullMQ worker (local / long-running host)
│   │   ├── config/                  env schema, permissions, constants
│   │   ├── docs/                    OpenAPI 3.1 document
│   │   ├── jobs/                    outbox, compliance and housekeeping jobs
│   │   ├── lib/                     prisma, jwt, cookies, storage, mailer, queue
│   │   ├── middleware/              auth, RBAC, plant scope, CSRF, rate limits
│   │   ├── modules/                 one folder per domain module
│   │   └── types/                   Express request augmentation
│   ├── prisma/
│   │   ├── models/                  domain schemas (identity, plant, operations…)
│   │   ├── migrations/              SQL migrations
│   │   └── seed/index.ts            idempotent demo seed
│   ├── tests/                       Vitest unit + integration suites
│   └── docs/                        deployment runbook, modules, git workflow
├── Frontend/
│   ├── src/
│   │   ├── app/                     App Router routes (auth + authenticated shell)
│   │   ├── components/              design system, tables, resource/record pages
│   │   ├── features/                per-module configs, lookups, custom panels
│   │   ├── lib/                     API client, formatting, types
│   │   ├── providers/               auth, plant scope, query, theme
│   │   └── proxy.ts                 root redirect (Next 16 proxy convention)
│   ├── next.config.ts               /api/v1 rewrite proxy to the backend
│   └── .env.example                 documented frontend environment
├── .github/workflows/               Backend CI + Frontend CI
└── README.md
```

---

## Quick start (local)

### Prerequisites

| Tool | Version |
| --- | --- |
| Node.js | 22.12+ (24 LTS recommended) |
| npm | 10+ |
| PostgreSQL | 15+ (local, Neon, Supabase or any managed provider) |
| Redis | 7+ (optional locally; required for shared rate limiting and queues) |

### 1. Backend

```bash
cd Backend
npm install
cp .env.example .env          # Windows: copy .env.example .env
```

Fill `Backend/.env` (at minimum `DATABASE_URL`, `JWT_ACCESS_SECRET`). Then:

```bash
npm run prisma:generate
npm run prisma:migrate        # creates/applies migrations in development
npm run db:seed               # permissions, roles, demo plants and accounts
npm run dev                   # http://localhost:4000
```

Checks:

```bash
curl http://localhost:4000/api/v1/health/live
curl http://localhost:4000/api/v1/health/ready
```

Swagger UI: <http://localhost:4000/docs>
OpenAPI JSON: <http://localhost:4000/api/v1/openapi.json>

### 2. Frontend

```bash
cd Frontend
npm install
cp .env.example .env.local
npm run dev                   # http://localhost:3000
```

`Frontend/.env.local` defaults:

```env
API_PROXY_TARGET=http://localhost:4000
NEXT_PUBLIC_API_BASE=/api/v1
```

The browser only talks to the Next.js origin. `next.config.ts` rewrites
`/api/v1/:path*` to `API_PROXY_TARGET`, so cookies stay first-party and no browser
CORS is involved.

> **Local tip:** the backend auth limiter covers `GET /auth/me` at 20 requests per
> 15 minutes per IP. During heavy frontend work set `RATE_LIMIT_ENABLED=false` in
> `Backend/.env`; re-enable it before a demo or deployment.

### 3. Optional worker (local)

```bash
cd Backend
npm run dev:worker
```

The worker schedules the outbox drain, compliance scan and housekeeping. Without
Redis the API still runs; scheduled jobs are simply skipped (both scans can also be
run on demand with the `job:*` scripts).

---

## Demo accounts

The seed creates one account per role. The password is controlled by
`SEED_DEMO_PASSWORD` (default `PowerPlant360!Demo`).

| Email | Role | Plant scope |
| --- | --- | --- |
| `admin@powerplant360.local` | SUPER_ADMIN | all plants |
| `plant.manager@powerplant360.local` | PLANT_MANAGER | GTPP |
| `ops.manager@powerplant360.local` | OPERATIONS_MANAGER | GTPP, KHPS |
| `shift.supervisor@powerplant360.local` | SHIFT_SUPERVISOR | GTPP |
| `operator@powerplant360.local` | OPERATOR | GTPP |
| `maintenance.manager@powerplant360.local` | MAINTENANCE_MANAGER | GTPP, KHPS |
| `maintenance.engineer@powerplant360.local` | MAINTENANCE_ENGINEER | GTPP |
| `technician@powerplant360.local` | TECHNICIAN | GTPP |
| `inventory.manager@powerplant360.local` | INVENTORY_MANAGER | GTPP, KHPS |
| `procurement.officer@powerplant360.local` | PROCUREMENT_OFFICER | GTPP, KHPS |
| `safety.officer@powerplant360.local` | SAFETY_OFFICER | GTPP, KHPS |
| `hr.officer@powerplant360.local` | HR_OFFICER | GTPP, KHPS |
| `auditor@powerplant360.local` | AUDITOR | GTPP, KHPS |

Seeded plants: `GTPP` (Ghorashal Thermal Power Plant) and `KHPS` (Kaptai Hydro
Power Station). The seed refuses to run in production unless
`SEED_ALLOW_PRODUCTION=true`.

---

## Environment variables

### Backend

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | yes | `development`, `test` or `production`. |
| `PORT` | local | HTTP port (default `4000`; ignored on Vercel). |
| `APP_URL` | yes | Public frontend origin (used in emails/links). |
| `API_URL` | yes | Public API origin. |
| `CORS_ORIGINS` | yes | Comma-separated allowed browser origins. |
| `LOG_LEVEL` | no | `debug`, `info`, `warn`, `error`. |
| `TRUST_PROXY` | production | `true` behind Vercel/another reverse proxy. |
| `RATE_LIMIT_ENABLED` | yes | Enables global/auth rate limiters (Redis-backed when configured). |
| `DATABASE_URL` | yes | **Direct** PostgreSQL connection, used by migrations and seed. |
| `APP_DATABASE_URL` | recommended | **Pooled** connection used by the running API (Neon `-pooler` host). |
| `TEST_DATABASE_URL` | tests | Isolated database for integration tests. |
| `REDIS_URL` | production | Redis endpoint for rate limiting, cache and BullMQ. Use TLS (`rediss://`) in production. |
| `JWT_ACCESS_SECRET` | yes | HS256 signing secret, at least 32 characters. |
| `ACCESS_TOKEN_TTL_SECONDS` | no | Access-token lifetime (default `900`). |
| `REFRESH_TOKEN_TTL_DAYS` | no | Refresh-token lifetime (default `7`). |
| `REFRESH_TOKEN_ABSOLUTE_DAYS` | no | Absolute session lifetime (default `30`). |
| `COOKIE_SECURE` | production | `true` when served over HTTPS. |
| `COOKIE_DOMAIN` | no | Leave empty for host-only cookies behind the Next proxy. |
| `FIREBASE_PROJECT_ID` | social login | Firebase project used to verify ID tokens. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | social login | Google identity credentials. |
| `DOCUMENT_STORAGE_DRIVER` | no | `local` (default) or `vercel-blob`. |
| `DOCUMENT_STORAGE_DIR` | local | Filesystem root for uploaded documents. |
| `BLOB_READ_WRITE_TOKEN` / `BLOB_STORE_ID` + `VERCEL_OIDC_TOKEN` | Blob driver | Provided automatically when a Blob store is connected to the Vercel project. |
| `CRON_SECRET` | scheduled jobs | Protects `/api/v1/internal/jobs/:job`. Vercel Cron sends it as a bearer token. |
| `SMTP_HOST` | no | Enables EMAIL notification delivery. |
| `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | with SMTP | Standard SMTP settings. |
| `SEED_DEMO_PASSWORD` | seed | Demo account password. |
| `SEED_ALLOW_PRODUCTION` | no | Must be `true` to run the demo seed in production. |

Never commit `.env`. Only `.env.example` belongs in git.

### Frontend

| Variable | Purpose |
| --- | --- |
| `API_PROXY_TARGET` | Server-side rewrite target for `/api/v1/*`. Local: `http://localhost:4000`; production: the backend URL. |
| `NEXT_PUBLIC_API_BASE` | Browser API base path. Keep `/api/v1`. |

---

## Deploy to Vercel

Deploy the backend and frontend as **two Vercel projects** from the same repository.
The backend is an Express app exported through a serverless entry point; the frontend
is a standard Next.js 16 project.

### 1. Provision PostgreSQL and Redis

- Create a PostgreSQL database (Neon is recommended).
- Keep two connection strings:
  - **direct** connection for migrations (`DATABASE_URL`);
  - **pooled** connection for the API (`APP_DATABASE_URL`).
- Create a Redis database (Redis Cloud, Upstash, etc.) and copy its URL.
  Set `maxmemory-policy noeviction` if the provider allows it.

### 2. Deploy the backend

1. In Vercel, **Add New → Project**, import this repository.
2. Set **Root Directory** to `Backend`.
3. Framework preset: **Other**.
4. Leave the Vercel **Build Command** and **Output Directory** empty. `Backend/vercel.json`
   explicitly builds `api/index.ts` with the `@vercel/node` builder, so Vercel does not
   look for a static `public` directory:
   ```json
   {
     "builds": [{ "src": "api/index.ts", "use": "@vercel/node" }],
     "routes": [{ "src": "/(.*)", "dest": "api/index.ts" }]
   }
   ```
5. Apply migrations once from your machine before the first deploy (and after schema
   changes). This uses the **direct** `DATABASE_URL`:
   ```bash
   cd Backend
   npm run prisma:deploy
   ```
6. Add the environment variables for **Production** (and Preview if needed):

   | Variable | Value |
   | --- | --- |
   | `NODE_ENV` | `production` |
   | `APP_URL` | `https://<frontend-project>.vercel.app` |
   | `API_URL` | `https://<backend-project>.vercel.app` |
   | `CORS_ORIGINS` | `https://<frontend-project>.vercel.app` |
   | `TRUST_PROXY` | `true` |
   | `COOKIE_SECURE` | `true` |
   | `RATE_LIMIT_ENABLED` | `true` |
   | `DATABASE_URL` | Neon **direct** URL |
   | `APP_DATABASE_URL` | Neon **pooled** URL |
   | `REDIS_URL` | Redis TLS URL (`rediss://…`) |
   | `JWT_ACCESS_SECRET` | at least 32 random characters |
   | `CRON_SECRET` | long random string (for scheduled jobs) |
   | `DOCUMENT_STORAGE_DRIVER` | `vercel-blob` (see [section 5](#5-document-storage-on-vercel)) |
   | `FIREBASE_PROJECT_ID`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | if social login is used |

7. Deploy, then seed once from your machine or a one-off environment:
   ```bash
   cd Backend
   npm run db:seed
   ```
   The seed refuses to run with `NODE_ENV=production` unless
   `SEED_ALLOW_PRODUCTION=true`; it is intended for demo environments only.

8. Verify:
   - `https://<backend>/api/v1/health/live`
   - `https://<backend>/api/v1/health/ready`
   - `https://<backend>/docs`

> **Region:** place the backend function in a region close to the database (for a
> Neon `us-east-2` database, a US East / Cleveland region is a good choice). Latency
> between function and database dominates response time. Select the same region for
> the frontend project so the server-side proxy hop is short.

> **Migrations:** the Vercel build does **not** run database migrations. Run
> `npm run prisma:deploy` before deploying a schema change (or add it to CI).

### 3. Deploy the frontend

1. **Add New → Project**, import the same repository again.
2. Set **Root Directory** to `Frontend`. Framework preset: **Next.js**.
3. Add environment variables:

   | Variable | Value |
   | --- | --- |
   | `API_PROXY_TARGET` | `https://<backend-project>.vercel.app` |
   | `NEXT_PUBLIC_API_BASE` | `/api/v1` |

4. Deploy, then update the backend `APP_URL` and `CORS_ORIGINS` with the final
   frontend URL and redeploy the backend if it changed.
5. Sign in with a seeded account.

Cookies are set by the backend but received by the browser on the frontend domain
through the Next rewrite, so `COOKIE_DOMAIN` should stay empty and `COOKIE_SECURE`
must be `true` in production.

### 4. Background jobs on Vercel

Vercel functions are short-lived, so the BullMQ worker (`npm run worker`) cannot run
there. The same jobs are exposed through a secret-protected endpoint:

```
GET|POST /api/v1/internal/jobs/outbox
GET|POST /api/v1/internal/jobs/compliance
GET|POST /api/v1/internal/jobs/housekeeping
```

Every request must include `Authorization: Bearer <CRON_SECRET>` (or
`X-Cron-Secret: <CRON_SECRET>`).

**Option A — Vercel Cron (Pro/Enterprise):** add to `Backend/vercel.json` and redeploy:

```json
"crons": [
  { "path": "/api/v1/internal/jobs/outbox", "schedule": "*/5 * * * *" },
  { "path": "/api/v1/internal/jobs/compliance", "schedule": "0 */6 * * *" },
  { "path": "/api/v1/internal/jobs/housekeeping", "schedule": "0 2 * * *" }
]
```

When `CRON_SECRET` exists in the project, Vercel sends it automatically as a bearer
token. Hobby plans only allow daily cron schedules; use Option B there.

**Option B — external scheduler (any plan):** create three jobs on a scheduler such
as cron-job.org, GitHub Actions or Upstash QStash and send the bearer header above.
Recommended schedule: outbox every 5 minutes, compliance every 6 hours, housekeeping
daily.

You can also run any job by hand:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://<backend>/api/v1/internal/jobs/outbox
```

### 5. Document storage on Vercel

Serverless functions have no persistent disk. For document uploads on Vercel:

1. Create a **private** Vercel Blob store and connect it to the backend project.
2. Set `DOCUMENT_STORAGE_DRIVER=vercel-blob`.
3. Leave the Blob credentials to Vercel: the SDK uses `BLOB_STORE_ID` +
   `VERCEL_OIDC_TOKEN`, or `BLOB_READ_WRITE_TOKEN` if you add one.

Documents are stored under private Blob keys of the form
`<documentId>/v<version>/<sha256-prefix>-<fileName>` and streamed back through the API
after authentication; no public document URLs are exposed. Locally
(`DOCUMENT_STORAGE_DRIVER=local`) files live under `Backend/storage/documents`, which
is git-ignored.

On Vercel the API never falls back to the local disk: a connected Blob store is
detected automatically, and if none is available the upload fails with a clear
configuration message. `/api/v1/health/ready` reports the active
`documentStorage` driver and whether it is configured.

> **Vercel request size:** Vercel Functions accept request bodies up to **4.5 MB**.
> The application's 25 MB document limit applies to self-hosted deployments; on
> Vercel, keep uploads below 4.5 MB or move to direct browser-to-Blob uploads.

### 6. Deployment checklist

- [ ] `DATABASE_URL` is the direct Neon URL; `APP_DATABASE_URL` is the pooled URL.
- [ ] `JWT_ACCESS_SECRET` is at least 32 random characters and **not** the shipped example.
- [ ] `COOKIE_SECURE=true`, `TRUST_PROXY=true`, `NODE_ENV=production`.
- [ ] `CORS_ORIGINS` and `APP_URL` use the final frontend HTTPS URL.
- [ ] `RATE_LIMIT_ENABLED=true` and Redis reachable.
- [ ] `CRON_SECRET` set and a scheduler configured for the three jobs.
- [ ] Blob store connected and `DOCUMENT_STORAGE_DRIVER=vercel-blob` if uploads are used.
- [ ] Demo password rotated or the demo users removed before a real deployment.
- [ ] Backend health endpoints and `/docs` reachable.
- [ ] Frontend can sign in and load the dashboard.

---

## Architecture

```
Browser ── HTTPS ──▶ Next.js (Vercel)
                        │  server-side rewrite /api/v1/*
                        ▼
                    Express API (Vercel Function)
                        │
        ┌───────────────┼─────────────────┐
        ▼               ▼                 ▼
   PostgreSQL        Redis          Document storage
   (Neon)       (rate limits,      (local volume or
                 cache, queues)     Vercel Blob)
```

Each backend module follows the same layering:

```
routes → validation → controller → service → repository → Prisma
```

- **Routes** attach authentication, permissions, CSRF and Zod validation.
- **Controllers** translate HTTP into service calls and shape responses.
- **Services** own business rules, plant-scope checks, transactions and auditing.
- **Repositories** contain Prisma queries and reusable includes.

---

## Authentication and security

1. `POST /api/v1/auth/login` with `{ email, password }`, or
   `POST /api/v1/auth/firebase` with `{ idToken }`.
2. The API returns an `HttpOnly` access-token cookie, an `HttpOnly` rotating refresh
   token and a readable CSRF cookie.
3. State-changing requests must echo the CSRF cookie in `X-CSRF-Token`; bearer-token
   clients are exempt.
4. `POST /api/v1/auth/refresh` rotates the refresh token; reuse revokes the whole
   session family.
5. `POST /api/v1/auth/logout` revokes the current session;
   `POST /api/v1/auth/logout-all` revokes every session for the user.
6. Social sign-in never auto-creates users: an administrator must provision the
   account first.

Additional protections:

- Helmet security headers, CORS allowlist and an Origin guard.
- Global and auth-specific rate limiting (Redis-backed when configured).
- Argon2id password hashing.
- Role/permission checks plus plant scoping on every plant-owned record.
- Append-only audit log enforced by a database trigger.

---

## API conventions

- Base path: `/api/v1`.
- Success responses: `{ "data": ..., "meta": ... }`.
- Errors: `application/problem+json` with a stable `code` and `requestId`.
- Validation: Zod at every route boundary.
- Interactive documentation: `GET /docs`; schema: `GET /api/v1/openapi.json`.

| Area | Routes |
| --- | --- |
| Health | `health/live`, `health/ready` |
| Auth | `auth/login`, `auth/firebase`, `auth/refresh`, `auth/logout`, `auth/logout-all`, `auth/me`, `auth/change-password`, `auth/sessions` |
| Users / RBAC | `users`, `rbac/roles`, `rbac/permissions` |
| Assets | `plants`, `units`, `equipment`, `equipment-categories`, `departments` |
| Dashboard / audit | `dashboard/overview`, `audit-logs` |
| Operations | shifts, generation records, outages, events, unit status |
| Maintenance | work orders, plans, failures, inspections |
| Inventory | warehouses, items, stock, reservations, goods receipts/issues |
| Procurement | suppliers, requisitions, purchase orders |
| Workforce | employees, attendance, leave, training, certifications |
| Safety | incidents, hazards, risk assessments, inspections, corrective actions, permits |
| Documents | categories, documents, versions, content, links, approvals |
| Platform | notifications, settings, workflow definitions/instances, search, reports |
| Jobs | `internal/jobs/outbox`, `internal/jobs/compliance`, `internal/jobs/housekeeping` |

---

## Background jobs

| Job | Interval | Purpose |
| --- | --- | --- |
| `outbox` | 1 minute | Deliver EMAIL notifications over SMTP and retry failures. |
| `compliance` | 6 hours | Raise notifications for overdue work orders and expiring certifications/documents. |
| `housekeeping` | daily | Delete expired idempotency keys and old delivered outbox rows. |

Local/long-running hosts use the BullMQ worker (`npm run worker`). Vercel deployments
use the scheduler endpoint described in
[Background jobs on Vercel](#4-background-jobs-on-vercel). Both scans can also be run
once with `npm run job:compliance` / `npm run job:housekeeping`.

---

## Performance notes

- **One database round trip per authenticated request.** `authenticate` loads the
  session and the user with roles/permissions/plant access in a single query instead
  of two sequential queries.
- **Connection pooling** — the API uses the Neon pooled URL; keep `max` modest per
  serverless instance (the client is configured for 10).
- **Compression** — JSON responses are gzip/brotli compressed when the client accepts it.
- **Query caching** — TanStack Query keeps list data for 30 seconds, disables refetch
  on window focus and keeps the previous page visible while the next one loads.
- **Bundle size** — `optimizePackageImports` is enabled for `lucide-react`, `date-fns`
  and `recharts`.
- **Region matters** — deploy the API near PostgreSQL and the frontend near the API.
  The rewrite proxy adds one hop; co-locating regions keeps it small.
- **Development is slower than production** — `next dev` compiles routes on demand and
  Neon round trips are visible in logs. Measure performance against `npm run build &&
  npm start`, not the dev server.

---

## Scripts

### Backend

| Script | Description |
| --- | --- |
| `npm run dev` | API with hot reload. |
| `npm run dev:worker` | BullMQ worker with hot reload. |
| `npm run build` | Compile to `dist/`. |
| `npm start` | Run the compiled API. |
| `npm run worker` | Run the compiled worker. |
| `npm run typecheck` | TypeScript check. |
| `npm run lint` | ESLint. |
| `npm test` | Unit + integration tests. |
| `npm run prisma:generate` | Generate the Prisma client. |
| `npm run prisma:validate` | Validate the Prisma schema. |
| `npm run prisma:migrate` | Create/apply a development migration. |
| `npm run prisma:deploy` | Apply migrations (CI/production). |
| `npm run prisma:studio` | Open Prisma Studio. |
| `npm run db:seed` | Seed permissions, roles and demo data. |
| `npm run job:compliance` | Run the compliance scan once. |
| `npm run job:housekeeping` | Run the housekeeping cleanup once. |

### Frontend

| Script | Description |
| --- | --- |
| `npm run dev` | Next.js dev server on port 3000. |
| `npm run build` | Production build. |
| `npm start` | Serve the production build. |
| `npm run lint` | ESLint. |
| `npm run typecheck` | `tsc --noEmit`. |

---

## Testing

```bash
cd Backend
npm run typecheck
npm run lint
npm test                    # unit + integration
npx vitest run tests/unit   # fast unit suite only
```

Integration tests use `TEST_DATABASE_URL` and never touch the development database.
They truncate and reseed fixtures, so expect a few minutes over a remote database.

Frontend currently has no automated test suite. Recommended: Vitest + Testing Library
for the dynamic form/action runner and Playwright for the login → dashboard →
work-order lifecycle path.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `429 Too Many Requests` while developing | Set `RATE_LIMIT_ENABLED=false` in `Backend/.env` and restart. Re-enable before demos. |
| Frontend shows “Cannot reach the API” | Check `API_PROXY_TARGET`, then open `/api/v1/health/live` through the frontend origin. |
| Login works but cookies disappear in production | Set `COOKIE_SECURE=true`, `TRUST_PROXY=true`, keep `COOKIE_DOMAIN` empty, and use HTTPS for both apps. |
| CORS error on login | Add the exact frontend origin to `CORS_ORIGINS` and redeploy the backend. |
| `401` immediately after deploy | Confirm the backend and frontend use the same public URLs and that the frontend proxy points at the backend. |
| Document upload fails on Vercel / “Document content not found” | Connect a **private** Vercel Blob store to the backend project, set `DOCUMENT_STORAGE_DRIVER=vercel-blob`, and redeploy. Files written to local disk on serverless are lost. Existing broken documents must be uploaded again. |
| Upload larger than 4.5 MB fails on Vercel | Vercel Functions cap request bodies at 4.5 MB; use a smaller file or direct Blob uploads. |
| Background notifications never leave the outbox | Configure the cron endpoint/scheduler and `CRON_SECRET`; locally start `npm run dev:worker`. |
| Prisma `P1001` / connection timeout | Verify `DATABASE_URL` is the direct host and `APP_DATABASE_URL` the pooled host; check the database is awake. |
| `STATIC_BUILD_NO_OUT_DIR` / “No Output Directory named public” | Vercel treated the backend as a static site. Keep `Backend/vercel.json` (it builds `api/index.ts` with `@vercel/node`), set Root Directory to `Backend`, and clear any custom Output Directory in project settings. |
| `prisma migrate deploy` fails | Run migrations manually from your machine before deploying; the Vercel build does not run them. |

---

## Contributing

`main` is protected; work on `feat/<scope>` or `fix/<scope>` branches and open a pull
request. Keep `.env` files and generated Prisma clients out of commits. Before opening
a PR run:

```bash
cd Backend && npm run typecheck && npm run lint && npx vitest run tests/unit
cd Frontend && npm run typecheck && npm run lint && npm run build
```

Never commit real credentials. If a secret is exposed, rotate it immediately.
