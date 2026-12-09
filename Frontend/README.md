# PowerPlant360 Frontend

Next.js 16 (App Router) frontend for the PowerPlant360 API in [`../Backend`](../Backend).
It is a role-aware, plant-scoped operations console covering assets, operations,
maintenance, inventory, procurement, workforce, safety, documents, reporting and
platform administration.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Turbopack) + React 19 |
| Language | TypeScript 5.9 (strict) |
| Styling | Tailwind CSS 4 + shadcn-style primitives (Radix-like local components) |
| Server state | TanStack Query 5 |
| Forms | React Hook Form + Zod 4 |
| Charts | Recharts 3 |
| UX | lucide-react, sonner, next-themes, date-fns |

## Quick start

The API must be running first (see `../Backend/README.md`). It listens on
`http://localhost:4000` and the demo seed must have been applied.

```bash
cd Frontend
npm install
cp .env.example .env.local   # defaults already work for local development
npm run dev                  # http://localhost:3000
```

> **Local tip:** the API's auth limiter also covers `GET /auth/me` at 20 requests
> per 15 minutes per IP. During active frontend development (frequent reloads and
> logins) set `RATE_LIMIT_ENABLED=false` in `Backend/.env`; re-enable it before a
> demo or deployment.

Sign in with a seeded account (password `PowerPlant360!Demo`):

| Email | Role |
| --- | --- |
| `admin@powerplant360.local` | `SUPER_ADMIN` |
| `plant.manager@powerplant360.local` | `PLANT_MANAGER` |
| `ops.manager@powerplant360.local` | `OPERATIONS_MANAGER` |
| `maintenance.manager@powerplant360.local` | `MAINTENANCE_MANAGER` |
| `inventory.manager@powerplant360.local` | `INVENTORY_MANAGER` |
| `procurement.officer@powerplant360.local` | `PROCUREMENT_OFFICER` |
| `safety.officer@powerplant360.local` | `SAFETY_OFFICER` |
| `hr.officer@powerplant360.local` | `HR_OFFICER` |
| `auditor@powerplant360.local` | `AUDITOR` |

## Environment

| Variable | Purpose |
| --- | --- |
| `API_PROXY_TARGET` | Server-side rewrite target for `/api/v1/*` (default `http://localhost:4000`). |
| `NEXT_PUBLIC_API_BASE` | Browser API base path (default `/api/v1`). |

The browser never calls the backend origin directly. `next.config.ts` rewrites
`/api/v1/:path*` to `API_PROXY_TARGET`, so cookies are first-party, CORS is not
needed in the browser, and the CSRF/refresh flow matches the backend model.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the dev server on port 3000. |
| `npm run build` | Production build. |
| `npm start` | Serve the production build. |
| `npm run lint` | ESLint. |
| `npm run typecheck` | `tsc --noEmit`. |

## Architecture

```
src/
  app/
    (auth)/login            email/password sign-in
    (app)/                  authenticated shell (AuthGuard + AppShell)
      dashboard             KPI overview
      assets/               plants, units, equipment, categories, departments
      operations/           shifts, generation, outages, events, unit status
      maintenance/          work orders, plans, failures, inspections
      inventory/            warehouses, items, stock, transactions, receipts/issues
      procurement/          suppliers, requisitions, purchase orders
      workforce/            employees, attendance, leave, training, certifications
      safety/               incidents, hazards, risk, inspections, permits
      documents/            controlled documents + categories
      reports/              generation, outages, maintenance, inventory, safety, attendance
      admin/                users, roles, settings, workflows, audit log
      profile               sessions and password change
  components/
    ui/                     design-system primitives
    layout/                 sidebar, topbar, command palette, notifications
    data-table.tsx          shared table with empty/loading/error states
    resource-page.tsx       config-driven list + create + row actions
    record-page.tsx         config-driven detail + edit + lifecycle actions
    record-actions.tsx      action runner (confirm / prompt / mutation)
  features/
    configs/                one config per resource (columns, forms, actions)
    registry.tsx            config lookup used by thin route pages
    lookups.ts              async select options for relationship fields
  lib/
    api.ts                  fetch client, CSRF, refresh rotation, problem+json
    types.ts                API/Auth/Plant types
  providers/
    auth-provider.tsx       /auth/me, login, logout, permission checks
    plant-provider.tsx      active plant scope, persisted in a cookie
  proxy.ts                  root redirect (auth guard lives client-side)
```

### Authentication & CSRF

1. `POST /auth/login` through the proxy sets `pp360_at`, `pp360_rt` and
   `pp360_csrf` cookies.
2. Every non-GET request echoes `pp360_csrf` in `X-CSRF-Token`.
3. A `401` triggers a single-flight `POST /auth/refresh` and one retry.
4. If refresh fails, the query cache is cleared and the user lands on `/login`.
5. The access token is HttpOnly, so the UI never stores tokens in JavaScript.

### Authorization

The backend is the source of truth. `/auth/me` returns `roles`, `permissions`,
`plantIds` and `isSuperAdmin`. Navigation, create buttons and lifecycle actions
are hidden with `useAuth().can(permission)`, but the server still enforces every
check.

### Plant scope

`PlantProvider` keeps the active plant in a cookie and sends `plantId` on
plant-scoped list queries. Non-super users are limited to `user.plantIds`;
super administrators can choose "All plants" or a specific plant.

### Config-driven resources

Most screens are ~45 lines of config (`src/features/configs/*`). A config declares
the endpoint, read/create permissions, columns, filters, create fields, row href
and lifecycle actions. `ResourcePage` and `RecordPage` render them consistently.
Custom components handle work-order execution, document binaries, reports,
roles, settings and workflows.

## Backend quirks handled here

- **OpenAPI drift** — the routers expose more operations than
  `/api/v1/openapi.json`; configs follow the route files and Zod schemas.
- **Decimals** — Prisma decimals may arrive as strings; cells normalize with
  `Number()`.
- **Documents** — creating a document requires metadata before content.
  `documents/page.tsx` creates metadata then `PUT /documents/:id/content`, which
  produces version 2. The detail page can upload further versions.
- **Work order checklist** — the API expects an array of strings; tasks are
  objects with `description` and optional `estimatedHours`.
- **No endpoints (yet)** — plant systems, work-order parts/labour creation,
  equipment/document category deletion and report export. Line-item editors for
  goods receipts/issues and requisition/PO lines currently accept JSON arrays.

## Tests

There is no frontend test suite yet. Recommended next step: Vitest + Testing
Library for the action runner and form schema builder, and Playwright for the
login → dashboard → work-order lifecycle path.

## Contributing

`main` is protected. Work on `feat/<scope>` branches and open a pull request.
Never commit `.env.local`. The backend CI only watches `Backend/**`; the frontend
workflow in `.github/workflows/frontend-ci.yml` covers `Frontend/**`.
