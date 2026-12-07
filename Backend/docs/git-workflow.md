# Git collaboration workflow

PowerPlant360 is developed by a small team on a protected `main` branch. Every change
lands through a pull request so that at least one other developer reviews it.

## Branch model

| Branch          | Purpose                                                        |
| --------------- | -------------------------------------------------------------- |
| `main`          | Always deployable. Protected. No direct pushes.                |
| `feat/<scope>`  | New functionality, for example `feat/maintenance-work-orders`. |
| `fix/<scope>`   | Bug fixes, for example `fix/refresh-token-rotation`.           |
| `chore/<scope>` | Tooling, dependencies, CI, documentation.                      |

Keep branches short-lived. Rebase or merge `main` into your branch before opening a PR.

## One-time setup

```bash
git clone https://github.com/Shaon812/Powerplant-Management-System.git
cd Powerplant-Management-System/Backend
npm install
cp .env.example .env   # fill in your own database/Redis/JWT values
```

Each developer uses their own database schema or Neon branch. Do not share `.env`
files. For local-only work you can create a Neon branch named after your feature.

## Daily loop

```bash
git switch main
git pull --ff-only
git switch -c feat/my-change

# work, commit in small logical chunks
git add -A
git commit -m "feat(module): short description"

git fetch origin
git rebase origin/main
git push -u origin feat/my-change
```

Open a pull request against `main`. The CI workflow must pass:

- dependency install
- Prisma client generation and migrations against a PostgreSQL service
- lint
- typecheck
- unit and integration tests
- production build

## Review rules

- At least one approving review before merge.
- No force-push to `main`.
- Do not commit `.env`, credentials, generated Prisma client, `dist`, or coverage output.
- Prefer squash merge and delete the branch after merge.
- Update the OpenAPI document and README when the API surface changes.
- Add or update tests for behavior changes.

## Protected settings on GitHub

Repository owner configuration:

1. **Settings → Branches → Add branch protection rule** for `main`.
2. Require a pull request before merging (1 approval).
3. Require status checks to pass: `Backend CI`.
4. Require branches to be up to date before merging.
5. Disallow force pushes and deletions.
6. Add the three developers under **Settings → Collaborators and teams**.

## Commit message convention

```
<type>(<scope>): <summary>

<body explaining why, not just what>
```

Types: `feat`, `fix`, `chore`, `docs`, `test`, `refactor`, `perf`, `security`.

## Database changes

- Every schema change gets its own migration in `prisma/migrations/`.
- Run `npm run prisma:migrate -- --name <change>` locally and commit the SQL.
- Use `npm run prisma:deploy` in CI/staging; never edit applied migrations.
- Seed changes must remain idempotent (`upsert`), so teammates can re-run them safely.
