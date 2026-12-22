# CI, migrations and Neon branches per PR

Part of the platform upgrade (P0). Read `docs/environments.md` first for which database is which.

## Changing the database schema

1. Edit `src/db/schema.ts`.
2. `npm run db:generate` writes the next `drizzle/00NN_*.sql` plus its snapshot and journal entry. Commit all three. Review the SQL; prefer `IF NOT EXISTS` / `IF EXISTS` where it costs nothing.
3. `npm run db:status` lists what the database you are pointed at is missing.
4. `npm run db:migrate -- --yes` applies the missing files, each in its own transaction, and records it in `drizzle.__drizzle_migrations`. Without `--yes` it only prints the target and stops.

Run these against local dev (the Neon `preview` branch) or a PR branch. Never against production `main`, except through the one-time baseline below and the approved production process. Cloud agents write the SQL and do not apply it to shared databases.

CI enforces the flow on every PR: it applies all migrations to an empty PostGIS database and fails if `src/db/schema.ts` changed without a migration.

### How the runner differs from `drizzle-kit migrate`
`drizzle-kit migrate` only looks at the newest recorded timestamp. Our history from 0010 on was applied by hand, so it would replay old files, and some of them insert data. `scripts/db-migrate.ts` records each file by content hash (the same table and hash format drizzle-kit uses) and only runs files that are missing.

### One-time baseline for databases that were migrated by hand
`preview` and `main` already contain the schema through 0034 but only record 10 migrations. Before the runner is used on one of them, mark the existing files as applied **without running them**:

```
DATABASE_URL_UNPOOLED=<that branch's direct URL> npm run db:status
DATABASE_URL_UNPOOLED=<that branch's direct URL> npm run db:migrate -- --baseline 0034 --yes
```

Check `db:status` first: use the number of the last migration that is really applied on that database. Baseline writes rows to `drizzle.__drizzle_migrations` only; no table or data changes. Do `preview` first (needed for the per-PR branches below). `main` needs it before the production migration process is set up in a later PR.

### Journal notes
- The journal now lists all 35 files (0000 to 0034). `0032_placeholder_skipped_number.sql` is a no-op that fills a number that was skipped.
- `drizzle/meta/0034_snapshot.json` is the current schema, so `db:generate` only produces the next change instead of a diff from 0005.

## CI (`.github/workflows/ci.yml`)
Four jobs run in parallel on every PR and on pushes to `main`: typecheck, lint and tests (PostGIS service, `db:migrate` + `catalog:import -- --offline`, then tests with `BANNQUET_CATALOG_DIRECT=1` so catalog reads hit Postgres without Next cache); build (with a `.next/cache` cache); migrations on a clean PostGIS database; and a final `CI passed` job. npm is cached by `package-lock.json`. `npm test` runs every `src/**/*.test.ts` and `scripts/**/*.test.ts`, so a new test file never has to be registered.

CI imports the catalog with `--offline`: only data in the repo, no calls to USGS or state GIS servers, so a slow government server can't time out a PR. The CI database therefore has no `freshwater_spot` rows and only the built-in saltwater rows; don't write a test that expects the live ones. `--offline` refuses to run on anything but a localhost database.

**Required checks (Jake, repo settings):** Settings → Branches → rule for `main` → require status checks → select **CI passed** (a single check that covers all jobs).

## Neon branch per PR (`.github/workflows/neon-pr-branch.yml`)
When switched on, every PR gets a Neon branch `preview/pr-<number>` created from the `preview` branch (test data only, no real member data), with the PR's migrations applied to it. It is deleted when the PR closes, and it expires after 14 days if cleanup is ever skipped. The workflow never touches `main` or the shared `preview` branch, and it is skipped for fork PRs.

Configured and on: repo variable `NEON_PROJECT_ID` and secret `NEON_API_KEY` are set, and `preview` is baselined through 0034. The workflow must pass `database: bannquet` and `role: bannquet_owner` to `neondatabase/create-branch-action` (its defaults are `neondb` / `neondb_owner`, which this project does not have). Open or push to any PR and the "Neon branch per PR" run appears in the Actions tab.

### Pointing the Vercel preview at the PR branch (optional, separate step)
The workflow creates and migrates the branch, which already validates every migration on a real Neon copy. Vercel preview deployments still use the shared `preview` branch until `DATABASE_URL` is wired per PR. The simplest way is Neon's Vercel integration (Neon console → Integrations → Vercel). If you turn it on: set its parent branch to `preview` (not `main`), restrict it to Preview, and expect it to manage `DATABASE_URL` on previews. That changes Vercel env vars, so do it deliberately and tell me first; I did not touch any.
