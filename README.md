# PowerPlant360 — Integrated Power Plant Management System

PowerPlant360 is an industry-style, role-based web application for running the
operational, technical, administrative and compliance work of a power plant. It
ships as two deployable applications in one repository:

| Application | Stack | Location |
| --- | --- | --- |
| REST API | Express 5 · Prisma 7 · PostgreSQL · Redis · BullMQ | [`Backend/`](Backend) |
| Web console | Next.js 16 · React 19 · Tailwind CSS 4 · TanStack Query | [`Frontend/`](Frontend) |

The backend is the security boundary. Every protected endpoint is authenticated,
authorised by permission and scoped to the plants the caller can access. The
frontend mirrors those rules in navigation and action visibility, but never
replaces server-side enforcement.

---

## Table of contents

- [Feature highlights](#feature-highlights)
- [Repository layout](#repository-layout)
- [Modules and screens](#modules-and-screens)
- [Roles and permissions](#roles-and-permissions)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Demo accounts](#demo-accounts)
- [Environment variables](#environment-variables)
- [API conventions](#api-conventions)
- [Authentication and security](#authentication-and-security)
- [Background jobs](#background-jobs)
- [Scripts](#scripts)
- [Testing](#testing)
- [Deployment](#deployment)
- [Known limitations and roadmap](#known-limitations-and-roadmap)
- [Contributing](#contributing)

---

## Feature highlights

- **Asset register** — plants, generating units, plant systems, equipment
  categories, equipment hierarchy, criticality and condition history.
- **Operations** — shift definitions, assignments and handover logs; interval
  generation records with verification; planned/forced outages; operational
  events; unit status timeline.
- **Maintenance** — work orders with a guarded lifecycle, tasks, checklists,
  assignments, comments, parts, labour and status history; preventive plans;
  equipment failures; inspections and findings.
- **Inventory** — plant warehouses, global item master, stock balances with
  optimistic versioning, immutable transaction ledger, reservations, goods
  receipts and goods issues.
- **Procurement** — suppliers with contacts and ratings, purchase requisitions,
  purchase orders and receiving status.
- **Workforce** — employees, skills, attendance, leave decisions, training and
  certification expiry tracking.
- **Safety** — incidents, hazards, risk assessments (likelihood × severity),
  safety inspections, corrective actions and permits to work.
- **Documents** — category tree, controlled documents, versions, approval
  decisions, entity links and binary content storage with SHA-256 checksums.
- **Platform** — per-user notifications, global search, system settings,
  generic approval workflows, operational reports and an append-only audit log.
- **Operations console** — plant switcher, permission-aware navigation,
  `⌘K` global search, notification centre, dark mode and responsive layout.

---

## Repository layout

```
Powerplant-Management-System/
├── Backend/
│   ├── src/
│   │   ├── app.ts                 Express app assembly
│   │   ├── server.ts              HTTP server + graceful shutdown
│   │   ├── worker.ts              BullMQ worker process
│   │   ├── config/                env schema, permissions, constants
│   │   ├── docs/                  OpenAPI 3.1 document
│   │   ├── jobs/                  outbox dispatch, compliance, housekeeping
│   │   ├── lib/                   prisma, jwt, cookies, storage, mailer, queue
│   │   ├── middleware/            auth, RBAC, plant scope, CSRF, rate limits
│   │   ├── modules/               one folder per domain module
│   │   └── types/                 Express request augmentation
│   ├── prisma/
│   │   ├── models/                domain schemas (identity, plant, operations…)
│   │   ├── migrations/            SQL migrations
│   │   └── seed/index.ts          idempotent demo seed
│   ├── tests/                     Vitest unit + integration suites
│   └── docs/                      deployment, modules, git workflow
├── Frontend/
│   ├── src/
│   │   ├── app/                   App Router routes (auth + authenticated shell)
│   │   ├── components/            design system, tables, resource/record pages
│   │   ├── features/              per-module configs, lookups, custom panels
│   │   ├── lib/                   API client, formatting, types
│   │   ├── providers/             auth, plant scope, query, theme
│   │   └── proxy.ts               root redirect (Next 16 proxy convention)
│   ├── next.config.ts             /api/v1 rewrite proxy
│   └── README.md                  frontend architecture notes
├── .github/workflows/             Backend CI + Frontend CI
└── README.md
```

---

## Modules and screens

### Backend modules

| Module | Mount | Permission prefix | Scope |
| --- | --- | --- | --- |
| Health | `/api/v1/health` | public | n/a |
| Auth | `/api/v1/auth` | public / authenticated | n/a |
| Users | `/api/v1/users` | `user:*`, `role:read` | global |
| RBAC | `/api/v1/rbac` | `role:read`, `role:update` | global |
| Departments | `/api/v1/departments` | `department:*` | global |
| Plants | `/api/v1/plants` | `plant:*` | n/a |
| Units | `/api/v1/units` | `unit:*` | plant |
| Equipment | `/api/v1` | `equipment:*`, `equipment_category:*` | plant |
| Dashboard | `/api/v1/dashboard` | `dashboard:read` | filtered |
| Audit | `/api/v1/audit-logs` | `audit:read` | filtered |
| Operations | `/api/v1` | `shift:*`, `generation:*`, `outage:*`, `operation:*` | plant |
| Maintenance | `/api/v1` | `work_order:*`, `maintenance_plan:*` | plant |
| Inventory | `/api/v1` | `inventory:*` | plant / global items |
| Procurement | `/api/v1` | `procurement:*`, `supplier:*` | plant / global suppliers |
| Workforce | `/api/v1` | `employee:*`, `attendance:*` | plant |
| Safety | `/api/v1` | `safety:*`, `permit:*` | plant |
| Documents | `/api/v1` | `document:*` | global |
| Notifications | `/api/v1/notifications` | `notification:read` | own records |
| Settings | `/api/v1/settings` | `settings:read`, `settings:update` | global |
| Workflows | `/api/v1` | `workflow:read`, `workflow:approve` | global |
| Search | `/api/v1/search` | `search:read` + per-entity permission | filtered |
| Reports | `/api/v1/reports` | `report:read` | filtered |

The authoritative endpoint list is `GET /api/v1/openapi.json`, rendered by
Swagger UI at `/docs`. Some routers expose operations that are not yet described
there; the route files and Zod schemas are the source of truth.

### Frontend routes

| Area | Routes |
| --- | --- |
| Overview | `/dashboard`, `/reports`, `/notifications`, `/profile` |
| Assets | `/assets/plants`, `/assets/plants/[id]`, `/assets/units`, `/assets/equipment`, `/assets/equipment/[id]`, `/assets/equipment-categories`, `/assets/departments` |
| Operations | `/operations/shift-definitions`, `/operations/shift-assignments`, `/operations/shift-logs`, `/operations/generation`, `/operations/outages`, `/operations/events`, `/operations/unit-status` |
| Maintenance | `/maintenance/work-orders`, `/maintenance/work-orders/[id]`, `/maintenance/plans`, `/maintenance/failures`, `/maintenance/inspections` |
| Inventory | `/inventory/warehouses`, `/inventory/items`, `/inventory/stock`, `/inventory/transactions`, `/inventory/reservations`, `/inventory/goods-receipts`, `/inventory/goods-issues` |
| Procurement | `/procurement/suppliers`, `/procurement/suppliers/[id]`, `/procurement/requisitions`, `/procurement/requisitions/[id]`, `/procurement/purchase-orders`, `/procurement/purchase-orders/[id]` |
| Workforce | `/workforce/employees`, `/workforce/employees/[id]`, `/workforce/attendance`, `/workforce/leave-requests`, `/workforce/training`, `/workforce/certifications`, `/workforce/skills` |
| Safety | `/safety/incidents`, `/safety/incidents/[id]`, `/safety/hazards`, `/safety/hazards/[id]`, `/safety/risk-assessments`, `/safety/inspections`, `/safety/corrective-actions`, `/safety/permits`, `/safety/permits/[id]` |
| Documents | `/documents`, `/documents/[id]`, `/documents/categories` |
| Administration | `/admin/users`, `/admin/users/[id]`, `/admin/roles`, `/admin/settings`, `/admin/workflows`, `/admin/audit-logs` |
| Auth | `/login` |

Screens are implemented with a config-driven resource system:
`Frontend/src/features/configs/*` declares columns, filters, create fields, row
links and lifecycle actions; `ResourcePage` and `RecordPage` render them. Custom
components cover work-order execution, document binaries, reports, the role
permission matrix, settings and workflows.

---

## Roles and permissions

Permissions use the `resource:action` form (for example `work_order:approve`).
Roles bundle permissions; users can hold multiple roles. `SUPER_ADMIN` always
retains every permission.

| Role | Typical responsibility |
| --- | --- |
| `SUPER_ADMIN` | Platform-wide administration and security configuration |
| `PLANT_MANAGER` | Plant-wide oversight and approvals |
| `OPERATIONS_MANAGER` | Operational records, shifts, generation, outages |
| `SHIFT_SUPERVISOR` | Shift logs, handovers and operational events |
| `OPERATOR` | Generation readings, shift logs and equipment faults |
| `MAINTENANCE_MANAGER` | Maintenance strategy, approvals and closure |
| `MAINTENANCE_ENGINEER` | Inspection, work orders and repairs |
| `TECHNICIAN` | Execution of assigned maintenance work |
| `INVENTORY_MANAGER` | Warehouses, spare parts, stock movements |
| `PROCUREMENT_OFFICER` | Suppliers, requisitions and purchase orders |
| `SAFETY_OFFICER` | Incidents, hazards, inspections, permits |
| `HR_OFFICER` | Employees, attendance, leave, training, certifications |
| `AUDITOR` | Read-only access to records and audit logs |

The full permission catalogue is defined in
[`Backend/src/config/permissions.ts`](Backend/src/config/permissions.ts) and is
seeded into the database. Role permissions can be edited in the console via
**Administration → Roles & permissions**.

---

## Architecture

### Backend

Modular monolith with a strict layering per module:

```
routes -> validation (Zod) -> controller -> service -> repository -> Prisma
```

- **Routes** attach authentication, permissions, CSRF and validation.
- **Controllers** translate HTTP to service calls and shape responses.
- **Services** own business rules, plant-scope checks, transactions and auditing.
- **Repositories** contain Prisma queries and reusable includes.

Additional infrastructure:

- Redis-backed rate limiting (global and auth-specific) with in-memory fallback.
- Helmet, CORS allowlist, Origin guard, double-submit CSRF and request IDs.
- Transactional outbox for notifications (email/SMS/push) with retries.
- Compliance scan for overdue work orders and expiring certifications/documents.
- Local filesystem document storage driver (S3-compatible seam in
  `src/lib/storage.ts`).
- Append-only audit log enforced by a database trigger.

### Frontend

- **App Router** with a client-rendered authenticated shell behind a session
  guard; route segments opt out of instant-navigation validation because they
  are client-gated.
- **Same-origin API proxy**: `next.config.ts` rewrites `/api/v1/*` to
  `API_PROXY_TARGET`, so cookies stay first-party and CORS is not involved in the
  browser.
- **API client** (`src/lib/api.ts`) handles `{ data, meta }` envelopes,
  `application/problem+json` errors, CSRF headers, single-flight refresh rotation
  and one retry after a `401`.
- **Auth provider** resolves `/auth/me`, exposes permission checks and session
  actions.
- **Plant provider** persists the active plant in a cookie and injects `plantId`
  into plant-scoped queries. Super administrators can select "All plants".
- **TanStack Query** owns server state; mutations invalidate affected queries.
- **React Hook Form + Zod** power generated create/edit forms; relationship
  fields load options from the API.
- **Recharts** renders dashboard and report charts.

See [`Frontend/README.md`](Frontend/README.md) for the frontend module map and
extension guide.

---

## Getting started

### Prerequisites

| Component | Requirement |
| --- | --- |
| Node.js | 22.12+ (24 LTS recommended; developed on Node 26) |
| npm | 10+ |
| PostgreSQL | 15+ (Neon or any hosted PostgreSQL) |
| Redis | 7+ (optional for the API, required for queues and distributed rate limits) |

### 1. Clone

```bash
git clone https://github.com/Shaon812/Powerplant-Management-System.git
cd Powerplant-Management-System
```

### 2. Backend

```bash
cd Backend
npm install
cp .env.example .env      # fill in database, Redis and secrets
npm run prisma:generate
npm run prisma:deploy     # apply committed migrations
npm run db:seed           # permissions, roles and demo data
npm run dev               # http://localhost:4000
```

Optional background worker (Redis required):

```bash
npm run dev:worker
```

Verify:

```bash
curl http://localhost:4000/api/v1/health/live
curl http://localhost:4000/api/v1/health/ready
```

### 3. Frontend

```bash
cd Frontend
npm install
cp .env.example .env.local
npm run dev               # http://localhost:3000
```

Open <http://localhost:3000> and sign in with a seeded account.

> **Local development note:** the API's auth rate limiter (20 requests per
> 15 minutes) also covers `GET /auth/me`. During active frontend development set
> `RATE_LIMIT_ENABLED=false` in `Backend/.env`; re-enable it before a demo or
> deployment.

---

## Demo accounts

The seed creates one account per role. The password is controlled by
`SEED_DEMO_PASSWORD` (default `PowerPlant360!Demo`).

| Email | Role | Plant scope |
| --- | --- | --- |
| `admin@powerplant360.local` | `SUPER_ADMIN` | all plants |
| `plant.manager@powerplant360.local` | `PLANT_MANAGER` | GTPP |
| `ops.manager@powerplant360.local` | `OPERATIONS_MANAGER` | GTPP, KHPS |
| `shift.supervisor@powerplant360.local` | `SHIFT_SUPERVISOR` | GTPP |
| `operator@powerplant360.local` | `OPERATOR` | GTPP |
| `maintenance.manager@powerplant360.local` | `MAINTENANCE_MANAGER` | GTPP, KHPS |
| `maintenance.engineer@powerplant360.local` | `MAINTENANCE_ENGINEER` | GTPP |
| `technician@powerplant360.local` | `TECHNICIAN` | GTPP |
| `inventory.manager@powerplant360.local` | `INVENTORY_MANAGER` | GTPP, KHPS |
| `procurement.officer@powerplant360.local` | `PROCUREMENT_OFFICER` | GTPP, KHPS |
| `safety.officer@powerplant360.local` | `SAFETY_OFFICER` | GTPP, KHPS |
| `hr.officer@powerplant360.local` | `HR_OFFICER` | GTPP, KHPS |
| `auditor@powerplant360.local` | `AUDITOR` | GTPP, KHPS |

Demo plant data includes **Ghorashal Thermal Power Plant (GTPP)** and **Kaptai
Hydro Power Station (KHPS)**, units, equipment categories, assets, warehouses,
stock, shifts and departments. The seed is idempotent and refuses to run in
production unless `SEED_ALLOW_PRODUCTION=true` is set.

---

## Environment variables

### Backend (`Backend/.env`)

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | `development`, `test` or `production` |
| `PORT` | API port (default `4000`) |
| `APP_URL` / `API_URL` | Public frontend and API URLs |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `LOG_LEVEL` | Pino log level |
| `TRUST_PROXY` | Enable when behind a reverse proxy |
| `RATE_LIMIT_ENABLED` | Enables Redis-backed rate limiting |
| `DATABASE_URL` | **Direct** PostgreSQL connection for migrations/seeding |
| `APP_DATABASE_URL` | **Pooled** connection used by the API |
| `TEST_DATABASE_URL` | Isolated database for integration tests |
| `REDIS_URL` | Redis endpoint for cache, rate limiting and BullMQ |
| `JWT_ACCESS_SECRET` | HS256 signing secret, at least 32 characters |
| `ACCESS_TOKEN_TTL_SECONDS` | Access-token lifetime (default 900) |
| `REFRESH_TOKEN_TTL_DAYS` | Refresh-token sliding lifetime (default 7) |
| `REFRESH_TOKEN_ABSOLUTE_DAYS` | Absolute session lifetime (default 30) |
| `COOKIE_SECURE` | `true` when served over HTTPS |
| `COOKIE_DOMAIN` | Optional shared cookie domain |
| `FIREBASE_PROJECT_ID` | Firebase project for ID-token exchange |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google identity configuration |
| `DOCUMENT_STORAGE_DIR` | Filesystem root for uploaded document content |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Optional email delivery |
| `SEED_DEMO_PASSWORD` | Demo account password |
| `SEED_ALLOW_PRODUCTION` | Allow seeding in production |

`.env` files are gitignored. Only `.env.example` belongs in git.

### Frontend (`Frontend/.env.local`)

| Variable | Purpose |
| --- | --- |
| `API_PROXY_TARGET` | Server-side rewrite target for `/api/v1/*` (default `http://localhost:4000`) |
| `NEXT_PUBLIC_API_BASE` | Browser API base path (default `/api/v1`) |
| `NEXT_PUBLIC_APP_NAME` | Display name |

---

## API conventions

- Base path: `/api/v1`
- OpenAPI document: `GET /api/v1/openapi.json`; Swagger UI: `/docs`
- Success envelope: `{ "data": ... }`
- Paginated lists: `{ "data": [...], "meta": { page, limit, total, totalPages, hasNext, hasPrevious } }`
- Default page size: 20; maximum: 100
- Sorting: `?sort=-createdAt` (descending) or `?sort=name`
- Errors: `application/problem+json` with a stable `code`, `detail`, optional
  `errors` and a `requestId`
- CSRF: cookie-authenticated writes must echo the `pp360_csrf` cookie in the
  `X-CSRF-Token` header
- Authentication: HttpOnly access cookie (`pp360_at`) plus rotated refresh cookie
  (`pp360_rt`); `Authorization: Bearer <token>` is supported for API clients

Common status codes: `400`, `401`, `403`, `404`, `409`, `413`, `422`, `429`, `503`.

---

## Authentication and security

1. `POST /auth/login` with `{ email, password }` (Argon2id verification), or
   `POST /auth/firebase` with a Firebase ID token.
2. The API sets an HttpOnly access cookie (15 minutes), an HttpOnly refresh
   cookie scoped to `/api/v1/auth` (7 days, rotating), and a readable CSRF cookie.
3. `POST /auth/refresh` rotates the refresh token; reuse revokes the whole token
   family.
4. `POST /auth/logout` revokes the current session; `POST /auth/logout-all`
   revokes every session for the user.
5. Social sign-in never auto-creates accounts; users must be provisioned by an
   administrator (`403 ACCOUNT_NOT_PROVISIONED` otherwise).

Additional controls:

- Helmet security headers, CORS allowlist and an Origin guard on writes.
- Redis-backed IP/route rate limiting (global 600/15 min, auth 20/15 min).
- Permission checks on every protected route and plant-scope assertions in
  services.
- Append-only audit log (database trigger rejects `UPDATE`/`DELETE`).
- Documents store SHA-256 checksums; binary content is served with an attachment
  header.
- Request IDs are attached to responses (`X-Request-Id`) and logs.

> Rotate any credential that has been shared in chat, an issue or a commit.
> Use TLS for PostgreSQL/Redis in production, set `COOKIE_SECURE=true`, and
> enable `TRUST_PROXY` behind a reverse proxy.

---

## Background jobs

The worker (`npm run worker`) handles:

- **Outbox dispatch** — non-in-app notifications are written to `OutboxMessage`
  and dispatched every minute with retries and visible `FAILED` state. Email is
  delivered over SMTP when configured.
- **Compliance scan** — every six hours, raises deduplicated notifications for
  overdue work orders, certifications and documents expiring within 30 days.
- **Housekeeping** — daily cleanup of expired idempotency keys and delivered
  outbox messages older than 30 days.

All jobs are safe to run without Redis; both scans can also run on demand:

```bash
npm run job:compliance
npm run job:housekeeping
```

---

## Scripts

### Backend

| Script | Description |
| --- | --- |
| `npm run dev` | API with hot reload |
| `npm run dev:worker` | BullMQ worker with hot reload |
| `npm run build` | Compile to `dist/` |
| `npm start` | Run the compiled API |
| `npm run worker` | Run the compiled worker |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |
| `npm test` | Vitest unit + integration tests |
| `npm run test:coverage` | Coverage report |
| `npm run prisma:generate` | Generate the Prisma client |
| `npm run prisma:migrate` | Create/apply a development migration |
| `npm run prisma:deploy` | Apply migrations (CI/production) |
| `npm run prisma:studio` | Prisma Studio |
| `npm run db:seed` | Seed permissions, roles and demo data |
| `npm run job:compliance` | Run the compliance scan once |
| `npm run job:housekeeping` | Run retention cleanup once |

### Frontend

| Script | Description |
| --- | --- |
| `npm run dev` | Next.js dev server on port 3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |

---

## Testing

Backend tests run with Vitest and Supertest:

```bash
cd Backend
npm test
npm run typecheck
npm run lint
```

Integration tests run against `TEST_DATABASE_URL` and truncate the public schema
between files, so **never point that variable at development or production data**.
When `TEST_DATABASE_URL` is absent, integration tests are skipped.

Frontend checks currently cover lint, type checking and a production build; a
Vitest/Playwright suite is on the roadmap.

---

## Deployment

Recommended topology:

- **Frontend** on Vercel (or any Node host) with `API_PROXY_TARGET` pointing at
  the API. Keeping the API behind the same origin (or the Next rewrite proxy)
  preserves first-party cookies and CSRF behaviour.
- **Backend** on a Node 24+ host with a pooled PostgreSQL connection
  (`APP_DATABASE_URL`), Redis for queues/rate limiting and a persistent volume for
  `DOCUMENT_STORAGE_DIR`.
- Set `COOKIE_SECURE=true`, `TRUST_PROXY=true`, a strict `CORS_ORIGINS` and a
  rotated `JWT_ACCESS_SECRET`.
- Run `npm run prisma:deploy` during release, then start both the API and worker
  processes.
- Configure backups for PostgreSQL and document storage; retention is handled by
  the housekeeping job.

See [`Backend/docs/deployment.md`](Backend/docs/deployment.md) for the detailed
runbook.

---

## Known limitations and roadmap

- **OpenAPI drift** — some router endpoints are not yet described in
  `src/docs/openapi.ts`; the route files and Zod schemas remain authoritative.
- **Document creation** requires metadata before content upload. The frontend
  creates metadata then uploads content as a new version; a single-step upload
  endpoint would be cleaner.
- **No backend endpoints yet** for plant systems, work-order parts/labour
  creation, equipment/document category deletion or report export.
- **Frontend line-item editors** for requisition/PO lines and goods
  receipts/issues currently accept JSON arrays; dedicated row editors are next.
- **Frontend detail pages** exist for the primary records (plants, equipment,
  work orders, suppliers, requisitions, POs, employees, incidents, hazards,
  permits, documents, users); other resources use list + row actions.
- **Frontend tests** — no committed Vitest/Playwright suite yet.
- **Reports export** is fully tabular for generation and low stock; other report
  tabs fall back to a JSON-shaped CSV.
- **Internationalisation and plant-timezone rendering** are not implemented.

---

## Contributing

`main` is protected; all work lands through pull requests.

| Branch | Purpose |
| --- | --- |
| `main` | Always deployable, protected |
| `feat/<scope>` | New functionality |
| `fix/<scope>` | Bug fixes |
| `chore/<scope>` | Tooling, dependencies, CI |

Commit format:

```
<type>(<scope>): <summary>

<body explaining why>
```

Types: `feat`, `fix`, `chore`, `docs`, `test`, `refactor`, `perf`, `security`.

Before opening a PR:

```bash
git switch main
git pull --ff-only
git switch -c feat/my-change
# work
git fetch origin
git rebase origin/main
git push -u origin feat/my-change
```

CI runs:

- **Backend CI** on `Backend/**` changes
- **Frontend CI** on `Frontend/**` changes

Never commit `.env` files, credentials, generated Prisma clients, `dist`,
coverage output or uploaded document storage. Update the OpenAPI document and
this README when the public surface changes. See
[`Backend/docs/git-workflow.md`](Backend/docs/git-workflow.md) for review rules.

---

## License

Proprietary. All rights reserved unless a separate licence is agreed by the
repository owner.
