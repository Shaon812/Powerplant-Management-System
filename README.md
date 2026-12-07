# PowerPlant360 — Integrated Power Plant Management System

PowerPlant360 is an industry-style, role-based platform for managing the operational,
technical, administrative, and maintenance activities of a power plant.

This repository currently contains the **backend API** (`Backend/`). The Next.js frontend
will be added in a later phase.

## Repository layout

```
Power-Plant-Management-System/
├── Backend/          # Express 5 + Prisma 7 + PostgreSQL API
├── docs/             # Project-level documentation (added as modules land)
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

## Technology

| Layer | Technology |
|---|---|
| Runtime | Node.js 22+ (developed on Node 26) |
| Language | TypeScript 5.9 |
| Framework | Express 5 |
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
