# Deployment and operations

This runbook covers running PowerPlant360 in production, plus the one-time
repository settings that only the GitHub owner can change.

## Topology

```
            ┌──────────────┐
  HTTPS ───▶│  reverse     │───▶ API instances (2+)
            │  proxy / TLS │
            └──────────────┘
                    │
        ┌───────────┼────────────┐
        ▼           ▼            ▼
   PostgreSQL     Redis     Document storage
   (primary)   (noeviction)  (volume or S3)
                    │
                    ▼
              Worker process (1+)
```

- **API** (`npm start`) is stateless apart from the document storage volume.
- **Worker** (`npm run worker`) owns BullMQ scheduling and the outbox, compliance,
  and housekeeping jobs. Run exactly one worker for deterministic scheduling, or
  rely on BullMQ's job scheduler locking if you scale out.
- **Redis** is required for rate limiting and queues; without it the process still
  serves requests but falls back to in-memory rate limiting and drops scheduled jobs.

## Environment

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | Direct PostgreSQL connection for migrations. |
| `APP_DATABASE_URL` | recommended | Pooled connection for runtime traffic. |
| `TEST_DATABASE_URL` | CI only | Never point at production. |
| `REDIS_URL` | production | Use TLS (`rediss://`) and `maxmemory-policy noeviction`. |
| `JWT_ACCESS_SECRET` | yes | At least 32 random characters; rotate on compromise. |
| `COOKIE_SECURE` | production | Set `true` behind HTTPS. |
| `TRUST_PROXY` | production | Set `true` behind a reverse proxy. |
| `CORS_ORIGINS` | yes | Comma-separated frontend origins. |
| `FIREBASE_PROJECT_ID` | for social login | Firebase project used to verify ID tokens. |
| `DOCUMENT_STORAGE_DIR` | yes | Persistent volume path for uploaded files. |
| `SMTP_HOST` | optional | Enables EMAIL notification delivery. |
| `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | with SMTP | Standard SMTP settings. |

Never commit `.env`.

## First deploy

```bash
npm ci
npx prisma generate
npx prisma migrate deploy
npm run db:seed        # development/demo only; refuses production unless allowed
npm run build
npm start              # API
npm run worker         # separate process
```

Health checks:

- `GET /api/v1/health/live` — process is up.
- `GET /api/v1/health/ready` — database reachable (and Redis when configured).

## Document storage

The default driver writes to `DOCUMENT_STORAGE_DIR` with:

- content-addressed file names (`<documentId>/v<n>/<sha256-prefix>-<name>`),
- path-traversal validation,
- a 25 MB request limit,
- SHA-256 checksums stored on the document and version rows.

For multiple API instances, mount the same volume (NFS/EFS) or replace
`src/lib/storage.ts` with an S3-compatible driver. The rest of the application only
depends on the exported functions (`storeDocumentFile`, `readDocumentFile`,
`documentFileExists`, `deleteStoredDocumentFile`).

Upload and download:

```bash
# upload raw bytes as a new version
curl -X PUT "$API/api/v1/documents/$ID/content" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/octet-stream" \
  -H "X-File-Name: drawing.pdf" \
  -H "X-Mime-Type: application/pdf" \
  --data-binary @drawing.pdf

# download the current version
curl -L -H "Authorization: Bearer $TOKEN" \
  "$API/api/v1/documents/$ID/content" -o drawing.pdf
```

## Notifications

- `IN_APP` notifications are rows and need no provider.
- `EMAIL` is delivered over SMTP when `SMTP_HOST` is configured.
- `SMS` and `PUSH` remain in the outbox as `FAILED` with a descriptive
  `lastError` until a provider adapter is added to `src/jobs/outbox.ts`.

Failed messages retry with exponential backoff and stop after five attempts, so
inspect `OutboxMessage` for operational gaps.

## Redis

- Require `maxmemory-policy noeviction`; evicting queue/cache keys silently breaks
  jobs and rate limiting.
- Managed Redis often blocks `CONFIG SET`. In that case set the eviction policy in
  the provider console; verify with the provider's dashboard or `INFO`.
- Use `rediss://` (TLS) in production.

## Security checklist

- Rotate every credential that has ever been shared in chat, an issue, or a commit.
- Enforce HTTPS end to end; set `COOKIE_SECURE=true` and `TRUST_PROXY=true`.
- Keep `DATABASE_URL` (migrations) on a direct connection and runtime on the pooled
  endpoint.
- Cookie-authenticated writes require `X-CSRF-Token`; Bearer clients are exempt
  because browsers never attach the header automatically.
- Audit logs are append-only: a database trigger rejects `UPDATE` and `DELETE`.
- Set up PostgreSQL backups and test a restore. Sessions, audit logs, and uploaded
  documents are the recovery-critical data.
- `npm audit` reports a ReDoS advisory in `effect@3.20.0`, pinned by the Prisma 7
  CLI. It is build/migration-time only; upgrade Prisma when patched.

## GitHub repository settings (owner only)

1. **Settings → Branches → Add branch protection rule** for `main`.
2. Require a pull request before merging (1 approval).
3. Require status checks: `Backend CI`, and require branches to be up to date.
4. Disallow force pushes and deletions.
5. **Settings → Collaborators and teams** → add the other two developers.
6. Keep Actions enabled; the workflow runs PostgreSQL 17, applies migrations, and
   runs lint, typecheck, unit + integration tests, and the production build.

## Background job operations

| Job | Schedule | Purpose |
| --- | --- | --- |
| `outbox.drain` | every minute | Dispatch external notifications. |
| `compliance.scan` | every 6 hours | Raise overdue/expiring notifications. |
| `housekeeping.run` | daily | Purge expired idempotency keys and old sent outbox rows. |

Run on demand:

```bash
npm run job:compliance
npm run job:housekeeping
```
