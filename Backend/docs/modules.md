# Backend modules

This page is a map of the API modules, their mount points, permission prefixes,
and plant-scoping behavior. The authoritative endpoint list is
`GET /api/v1/openapi.json` (Swagger UI at `/docs`).

Every router except `health` and the public auth endpoints applies
`authenticate` first. State-changing requests additionally require the CSRF
header (`X-CSRF-Token`) and an `Origin` header when the request comes from a
browser.

| Module       | Mount                            | Permission prefix                           | Plant scope |
| ------------ | -------------------------------- | ------------------------------------------- | ----------- |
| Health       | `/api/v1/health`                 | public                                      | n/a         |
| Auth         | `/api/v1/auth`                   | public / authenticated                      | n/a         |
| Users        | `/api/v1/users`                  | `user:*`, `role:read`                       | global      |
| RBAC         | `/api/v1/rbac`                   | `role:read`, `role:update`                  | global      |
| Departments  | `/api/v1/departments`            | `department:*`                              | global      |
| Plants       | `/api/v1/plants`                 | `plant:*`                                   | n/a         |
| Units        | `/api/v1/units`                  | `unit:*`                                    | plant       |
| Equipment    | `/api/v1` (`/equipment`, categories) | `equipment:*`, `equipment_category:*`   | plant       |
| Dashboard    | `/api/v1/dashboard`              | `dashboard:read`                            | filtered    |
| Audit        | `/api/v1/audit-logs`             | `audit:read`                                | filtered    |
| Operations   | `/api/v1`                        | `shift:*`, `generation:*`, `outage:*`, `operation:*` | plant |
| Maintenance  | `/api/v1`                        | `work_order:*`, `maintenance_plan:*`        | plant       |
| Inventory    | `/api/v1`                        | `inventory:*`                               | plant (warehouses), global (items) |
| Procurement  | `/api/v1`                        | `procurement:*`, `supplier:*`               | plant (requisitions/orders), global (suppliers) |
| Workforce    | `/api/v1`                        | `employee:*`, `attendance:*`                | plant       |
| Safety       | `/api/v1`                        | `safety:*`, `permit:*`                      | plant       |
| Documents    | `/api/v1`                        | `document:*`                                | global      |
| Notifications| `/api/v1/notifications`          | `notification:read` (own records only)      | n/a         |
| Settings     | `/api/v1/settings`               | `settings:read`, `settings:update`          | global      |
| Workflows    | `/api/v1`                        | `workflow:read`, `workflow:approve`         | global      |
| Search       | `/api/v1/search`                 | `search:read` plus per-entity permission    | filtered    |
| Reports      | `/api/v1/reports`                | `report:read`                               | filtered    |

## Conventions

- Responses are `{ "data": ..., "meta": ... }`. List endpoints return
  `meta: { page, limit, total, totalPages }`.
- Errors use `application/problem+json` with a stable `code`, `message`,
  `details`, and `requestId`.
- `plant`-scoped services call `assertPlantAccess` before reading or mutating
  records, and list queries are filtered to the caller's allowed plants.
  `SUPER_ADMIN` (and anyone with `*`) is unrestricted.
- Records are soft-deleted where the schema has `deletedAt`; audit logs are
  append-only from the application's perspective.

## Module notes

### Operations

Shift definitions/assignments/logs, interval generation records (with a
verification step), outages, operational events, and unit status changes.
Generation verification stamps `verifiedById` and is audited.

### Maintenance

Work orders run through a guarded state machine: `DRAFT → PENDING_APPROVAL →
APPROVED → IN_PROGRESS → PENDING_VERIFICATION → CLOSED`, with hold, cancel,
reject, and reopen transitions. Tasks, checklist items, comments, status
history, and assignments are part of the work-order aggregate. Maintenance
plans, equipment failures, and inspections are separate resources.

### Inventory

Warehouses are plant-scoped; item masters are global. Stock changes always go
through `StockTransaction` rows and update an `InventoryStock` balance with
optimistic `version` bumps. Transfers must stay inside one plant. Reservations
track reserved quantities separately from on-hand stock.

### Procurement

Suppliers (with contacts and ratings), purchase requisitions, and purchase
orders. Requisitions and orders support submit/approve/reject/cancel flows and
are plant-scoped.

### Workforce

Employees, skills, attendance, leave requests (with decisions), training
records, and certifications.

### Safety

Incidents, hazards, risk assessments (likelihood × severity score), safety
inspections, corrective actions (with verification), and permits to work
(submit → approve → activate → close).

### Documents

Document registry with versions, approval decisions, and links to other
entities. Two storage modes are supported:

- **Metadata registration** (existing clients): the client supplies
  `storageKey`, `fileName`, `mimeType`, and `sizeBytes`.
- **Server-side upload**: `PUT /documents/:id/content` accepts raw bytes and
  stores them under `DOCUMENT_STORAGE_DIR`, computing a SHA-256 checksum and
  creating the next version. `GET /documents/:id/content` streams the current
  version with an attachment header.

The local filesystem driver is suitable for a single API instance with a
persistent volume. The storage module (`src/lib/storage.ts`) is the seam for an
S3-compatible driver in multi-instance deployments.

### Platform

Notifications are per-user and paginated. Workflow definitions define ordered
approval steps; instances advance step-by-step and notify the requester on
completion or cancellation. Global search queries only entity types the caller
can read. Reports are computed from Prisma reads and require `report:read`.

## Data protection

- `AuditLog` is append-only at the database level: a trigger rejects `UPDATE`
  and `DELETE`, so history cannot be rewritten even by a direct SQL session.
  Schema resets use `TRUNCATE`, which is unaffected by the row-level trigger.
- Expired idempotency keys and delivered outbox messages older than 30 days are
  removed by the daily housekeeping job. Pending messages are never purged.

## Background jobs

The worker process (`npm run worker`) drains the transactional outbox, runs the
compliance scan, and runs daily housekeeping. See the "Background jobs" section
of the backend README.
