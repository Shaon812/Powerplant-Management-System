# PowerPlant360 — Integrated Power Plant Management System

PowerPlant360 is an industry-style, role-based platform for managing the operational,
technical, administrative, and maintenance activities of a power plant.

This repository contains the **backend API** (`Backend/`) and the **Next.js frontend**
(`Frontend/`).

## Repository layout

```
Power-Plant-Management-System/
├── Backend/          # Express 5 + Prisma 7 + PostgreSQL API
├── Frontend/         # Next.js 16 + Tailwind + TanStack Query console
├── .github/          # Backend and frontend CI workflows
└── README.md
```

## Backend quick start

See [`Backend/README.md`](Backend/README.md) for full setup instructions.

```bash
cd Backend
npm install
npm run prisma:generate
npm run prisma:migrate
npm run db:seed
npm run dev
# optional: background jobs (outbox dispatch, compliance scan)
npm run dev:worker
```

The API listens on `http://localhost:4000` and exposes:

- `GET /api/v1/health/live`
- `GET /api/v1/health/ready`
- `GET /api/v1/...`
- `GET /api/v1/openapi.json` — OpenAPI 3.1 document
- `GET /docs` — Swagger UI

## Frontend quick start

The frontend proxies `/api/v1/*` to the API, so both services run side by side.

```bash
cd Frontend
npm install
cp .env.example .env.local
npm run dev
# http://localhost:3000 — sign in with a seeded account
```

Seeded demo password: `PowerPlant360!Demo`. See
[`Frontend/README.md`](Frontend/README.md) for the module map and architecture.

## Technology

| Layer | Technology |
|---|---|
| Runtime | Node.js 22+ (developed on Node 26) |
| Language | TypeScript 5.9 |
| Backend | Express 5 |
| Frontend | Next.js 16 + React 19 + Tailwind CSS 4 + TanStack Query |
| ORM | Prisma 7 + PostgreSQL |
| Auth | JWT access + rotating refresh tokens, Firebase/Google identity exchange |
| Cache/queue | Redis + BullMQ |
| Validation | Zod |
| Tests | Vitest + Supertest |

## Collaboration

`main` is protected on GitHub. All work happens on short-lived branches and is merged
through pull requests. See [`Backend/docs/git-workflow.md`](Backend/docs/git-workflow.md).

Three developers can work independently from their own GitHub accounts after being added
as collaborators by the repository owner.

## Security

- Never commit `.env` files or credentials.
- Rotate any credential that has been shared in a chat, issue, or commit.
- The backend is the enforcement point for every permission and plant-scope check.
