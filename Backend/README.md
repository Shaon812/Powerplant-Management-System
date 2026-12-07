# PowerPlant360 Backend

Industry-style backend API for **PowerPlant360**, an integrated power plant management
platform. The API is a modular monolith built with **Express 5**, **TypeScript**,
**Prisma 7**, **PostgreSQL**, **Redis**, and **BullMQ**.

The server is the security boundary: every protected route is authenticated, checked
against role permissions, and scoped to the plants the user is allowed to access.

---

## Highlights

- **Authentication** — email/password (Argon2id) and Firebase ID-token exchange.
- **Sessions** — short-lived JWT access token plus an opaque, rotating refresh token.
  Refresh-token reuse revokes the whole token family.
- **Authorization** — role/permission based (`resource:action`) and plant-scoped.
  Super Administrators bypass plant scope; everyone else is restricted to assigned plants.
- **Auditability** — security-relevant actions are written to `AuditLog`.
- **Validation** — every input is validated with Zod at the route boundary.
- **Abuse protection** — Helmet, CORS allowlist, Origin guard, CSRF double-submit,
  IP/route rate limiting backed by Redis.
- **Background jobs** — BullMQ queues for notifications, reports, and maintenance.
- **API docs** — OpenAPI 3.1 JSON at `/api/v1/openapi.json`, Swagger UI at `/docs`.
- **Pre-provisioned accounts only** — social sign-in never auto-creates a user.

---

## Requirements

| Component  | Version                                                                    |
| ---------- | -------------------------------------------------------------------------- |
| Node.js    | 24 LTS recommended (>= 22.12 supported)                                    |
| PostgreSQL | 15+ (Neon, Supabase, or self-hosted)                                       |
| Redis      | 7+ (optional in development; required for queues and shared rate limiting) |

Docker is **not** required when using hosted PostgreSQL and Redis.

---

## Quick start

```bash
cd Backend
npm install
cp .env.example .env      # then fill in real values
npm run prisma:generate
npm run prisma:migrate    # create/apply the schema
npm run db:seed           # permissions, roles, demo plants/users
npm run dev               # http://localhost:4000
```

Readiness check:

```bash
curl http://localhost:4000/api/v1/health/ready
```

Open Swagger UI at <http://localhost:4000/docs>.

### Seeded demo accounts

The seed creates one account per role. The demo password is controlled by
`SEED_DEMO_PASSWORD` (default `PowerPlant360!Demo`).

| Email                                      | Role                 | Plant scope |
| ------------------------------------------ | -------------------- | ----------- |
| `admin@powerplant360.local`                | SUPER_ADMIN          | all plants  |
| `plant.manager@powerplant360.local`        | PLANT_MANAGER        | GTPP        |
| `ops.manager@powerplant360.local`          | OPERATIONS_MANAGER   | GTPP, KHPS  |
| `shift.supervisor@powerplant360.local`     | SHIFT_SUPERVISOR     | GTPP        |
| `operator@powerplant360.local`             | OPERATOR             | GTPP        |
| `maintenance.manager@powerplant360.local`  | MAINTENANCE_MANAGER  | GTPP, KHPS  |
| `maintenance.engineer@powerplant360.local` | MAINTENANCE_ENGINEER | GTPP        |
| `technician@powerplant360.local`           | TECHNICIAN           | GTPP        |
| `inventory.manager@powerplant360.local`    | INVENTORY_MANAGER    | GTPP, KHPS  |
| `procurement.officer@powerplant360.local`  | PROCUREMENT_OFFICER  | GTPP, KHPS  |
| `safety.officer@powerplant360.local`       | SAFETY_OFFICER       | GTPP, KHPS  |
| `hr.officer@powerplant360.local`           | HR_OFFICER           | GTPP, KHPS  |
| `auditor@powerplant360.local`              | AUDITOR              | GTPP, KHPS  |

> The seed refuses to run in production unless `SEED_ALLOW_PRODUCTION=true` is set.
> Rotate the demo password before any non-local deployment.

---

## Environment variables

See [`.env.example`](.env.example) for the full list. The most important values:

| Variable              | Purpose                                                                        |
| --------------------- | ------------------------------------------------------------------------------ |
| `DATABASE_URL`        | **Direct** PostgreSQL connection used by migrations and seeding.               |
| `APP_DATABASE_URL`    | **Pooled** connection used by the running API (Neon `-pooler` host).           |
| `TEST_DATABASE_URL`   | Isolated database for integration tests. Never point this at development data. |
| `REDIS_URL`           | Redis endpoint for cache, rate limiting, and BullMQ.                           |
| `JWT_ACCESS_SECRET`   | HS256 signing secret, **at least 32 characters**.                              |
| `CORS_ORIGINS`        | Comma-separated frontend origins allowed to call the API.                      |
| `COOKIE_SECURE`       | Set `true` when serving over HTTPS.                                            |
| `FIREBASE_PROJECT_ID` | Firebase project used to verify ID tokens.                                     |
| `DOCUMENT_STORAGE_DIR`| Filesystem root for uploaded document content (default `storage/documents`).    |
| `SMTP_*`              | Optional SMTP delivery for EMAIL notifications (`HOST`, `PORT`, `SECURE`, `USER`, `PASS`, `FROM`). |

Never commit `.env`. Only `.env.example` belongs in git.

---

## Architecture

```
src/
  app.ts                 Express app assembly (middleware + route mounting)
  server.ts              HTTP server and graceful shutdown
  worker.ts              BullMQ worker process
  config/                env validation, constants, permission/role catalog
  docs/                  OpenAPI document
  jobs/                  outbox dispatch, compliance scan, housekeeping
  lib/                   prisma, logger, errors, jwt, tokens, cache, queue, audit, storage, mailer
  middleware/            auth, authorization, plant scope, CSRF, validation, errors
  modules/
    auth/                login, Firebase exchange, refresh rotation, sessions
    users/               pre-provisioned user administration
    rbac/                roles and permission catalog
    departments/         departments within plants
    plants/              plant lifecycle
    units/               generating units
    equipment/           assets and equipment categories
    operations/          shifts, generation, outages, events, unit status
    maintenance/         work orders, plans, failures, inspections
    inventory/           warehouses, stock, reservations, goods documents
    procurement/         suppliers, requisitions, purchase orders
    workforce/           employees, attendance, leave, training, certifications
    safety/              incidents, hazards, assessments, permits
    documents/           document registry, versions, binary content, links
    notifications/       per-user notifications
    settings/            system settings
    workflows/           generic approval workflows
    search/              permission-filtered global search
    reports/             operational reporting
    dashboard/           plant-scoped KPI overview
    audit/               audit log query
    health/              liveness and readiness
  types/                 Express request augmentation and auth types
prisma/
  schema.prisma          generator and datasource
  models/*.prisma        domain schemas (identity, plant, operations, ...)
  migrations/            SQL migrations
  seed/index.ts          idempotent seed
scripts/                 test-db setup and on-demand job runners
tests/
  unit/                  fast unit tests
  integration/           API + database integration tests
```

Each module follows the same layering:

```
routes -> validation -> controller -> service -> repository -> Prisma
```

- **Routes** attach authentication, permissions, CSRF, and validation.
- **Controllers** translate HTTP to service calls and shape responses.
- **Services** own business rules, plant-scope checks, transactions, and auditing.
- **Repositories** contain Prisma queries and reusable includes.

### Background jobs

The worker (`src/worker.ts`) handles two recurring concerns:

- **Outbox** (`src/jobs/outbox.ts`): non-in-app notifications are written to the
  `OutboxMessage` table and dispatched by a BullMQ job scheduler every minute.
  Messages are claimed atomically, retried with exponential backoff, and moved to
  `FAILED` after five attempts so failures are visible instead of being dropped.
  `EMAIL` is delivered over SMTP when `SMTP_HOST` is set; SMS and PUSH need
  additional providers and stay `FAILED` with a descriptive `lastError` until then.
- **Compliance scan** (`src/jobs/compliance.ts`): runs every six hours and raises
  deduplicated in-app notifications for overdue work orders, certifications, and
  documents that expire within 30 days.
- **Housekeeping** (`src/jobs/housekeeping.ts`): runs daily and removes expired
  idempotency keys plus delivered outbox messages older than 30 days. Pending
  outbox messages are never removed, so a delivery backlog stays visible.

All jobs write to PostgreSQL and are safe to run without Redis. Redis is only
needed for scheduling; both scans can also be run on demand:

```bash
npm run job:compliance
npm run job:housekeeping
```

---

## Authentication flow

1. `POST /api/v1/auth/login` with `{ email, password }`, or
   `POST /api/v1/auth/firebase` with `{ idToken }`.
2. The API returns an `HttpOnly` access-token cookie, an `HttpOnly` refresh-token
   cookie, and a readable CSRF cookie.
3. Cookie-authenticated state-changing requests must send the CSRF cookie value
   in the `X-CSRF-Token` header. Bearer-token requests are exempt because browsers
   do not attach that header automatically.
4. `POST /api/v1/auth/refresh` rotates the refresh token and issues a new access token.
   Reusing a revoked refresh token revokes the entire session family.
5. `POST /api/v1/auth/logout` revokes the current session;
   `POST /api/v1/auth/logout-all` revokes every session for the user.

Bearer tokens are also accepted for API clients:

```
Authorization: Bearer <access-token>
```

### Social sign-in policy

Firebase verifies the user's identity. The API then looks for an existing
PowerPlant360 user by linked identity or verified email. If no account exists, the
request is rejected with `403 ACCOUNT_NOT_PROVISIONED`. Accounts are only created by
an administrator.

---

## Authorization model

- Permissions are strings in `resource:action` form (for example `work_order:approve`).
- Roles bundle permissions; users can hold multiple roles.
- `SUPER_ADMIN` always retains every permission.
- Non-super users are restricted to their `UserPlantAccess` plants. Services call
  `assertPlantAccess` before reading or mutating plant-owned records.
- List endpoints automatically filter by allowed plant IDs.

To add a permission:

1. Add it to `PERMISSION_DEFINITIONS` in `src/config/permissions.ts`.
2. Assign it to roles in `ROLE_DEFINITIONS`.
3. Re-run `npm run db:seed`.
4. Protect the route with `authorize('resource:action')`.

---

## API surface (implemented)

| Area        | Routes                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------- |
| Health      | `GET /api/v1/health/live`, `GET /api/v1/health/ready`                                       |
| Auth        | `login`, `firebase`, `refresh`, `logout`, `logout-all`, `me`, `change-password`, `sessions` |
| Users       | list/create/get/update/deactivate, replace roles, replace plant scope                       |
| RBAC        | list roles, list permissions, replace role permissions                                      |
| Departments | list/create/get/update/delete                                                               |
| Plants      | list/create/get/update/archive                                                              |
| Units       | list/create/get/update/delete                                                               |
| Equipment   | list/create/get/update/archive, categories                                                  |
| Dashboard   | `GET /api/v1/dashboard/overview`                                                            |
| Audit       | `GET /api/v1/audit-logs`                                                                    |
| Operations  | shift definitions/assignments/logs, generation records/verify, outages, events, unit status |
| Maintenance | work orders (full lifecycle), maintenance plans, equipment failures, inspections            |
| Inventory   | warehouses, items, stock receive/issue/adjust/transfer, reservations, goods receipts/issues |
| Procurement | suppliers/contacts/ratings, purchase requisitions, purchase orders                          |
| Workforce   | employees, skills, attendance, leave requests, training, certifications                     |
| Safety      | incidents, hazards, risk assessments, inspections, corrective actions, permits to work      |
| Documents   | categories, documents, versions, binary content upload/download, links, approval decisions  |
| Platform    | notifications, system settings, workflow definitions/instances, global search, reports      |
| Jobs        | outbox dispatch, compliance scan (overdue work orders, expiring certifications/documents)  |
| Docs        | `GET /api/v1/openapi.json`, `GET /docs`                                                     |

Responses use `{ "data": ..., "meta": ... }`. Errors use
`application/problem+json` with a stable `code` and `requestId`.

---

## Scripts

| Script                    | Description                              |
| ------------------------- | ---------------------------------------- |
| `npm run dev`             | Start the API with hot reload.           |
| `npm run dev:worker`      | Start the BullMQ worker with hot reload. |
| `npm run build`           | Compile to `dist/`.                      |
| `npm start`               | Run the compiled API.                    |
| `npm run worker`          | Run the compiled worker.                 |
| `npm run typecheck`       | TypeScript check without emitting.       |
| `npm run lint`            | ESLint.                                  |
| `npm test`                | Vitest unit + integration tests.         |
| `npm run job:compliance`  | Run the compliance scan once, on demand. |
| `npm run job:housekeeping`| Run data retention cleanup once, on demand. |
| `npm run test:coverage`   | Coverage report.                         |
| `npm run prisma:generate` | Generate the Prisma client.              |
| `npm run prisma:migrate`  | Create/apply a development migration.    |
| `npm run prisma:deploy`   | Apply migrations in CI/production.       |
| `npm run db:seed`         | Seed permissions, roles, and demo data.  |

---

## Testing

```bash
npm test
npm run typecheck
npm run lint
```

Unit tests cover the permission catalog, pagination, token handling, auth-user
flattening, and authorization/plant-scope middleware. Integration tests cover the core
API and every domain module (operations, maintenance, inventory, procurement, workforce,
safety, documents, platform, search, reports).

Integration tests run against `TEST_DATABASE_URL` and never against the development
database. When `TEST_DATABASE_URL` is missing they are skipped. Each integration file
truncates the public schema and reseeds fixtures:

```bash
npx vitest run tests/integration
```

The test database is a remote PostgreSQL instance, so the suite is network-bound:
expect several minutes for a full run. Vitest timeouts (`180s` per test, `300s` per
hook) and the test-only Prisma transaction budget are raised to accommodate high
round-trip latency. Running the suite against a database in the same region is
noticeably faster.

---

## Deployment

See [`docs/deployment.md`](docs/deployment.md) for topology, environment matrix,
document storage, SMTP, Redis requirements, backups, and the GitHub owner
checklist (branch protection and collaborators).

---

## Security notes

- Rotate any credentials that have been shared in chat or committed by mistake.
- Use TLS for PostgreSQL and Redis in production. The current development Redis
  endpoint is plaintext.
- Set `COOKIE_SECURE=true` and configure `TRUST_PROXY` behind a reverse proxy.
- Keep `main` protected; all work goes through pull requests.
- Audit logs are append-only at the database level (trigger-enforced) and from the
  application's perspective.
- `npm audit` reports a ReDoS advisory in `effect@3.20.0`, pinned by the Prisma 7
  CLI (`@prisma/config`). It is a build/migration-time dependency that never parses
  request data; resolve it by upgrading Prisma when a patched release is available.
