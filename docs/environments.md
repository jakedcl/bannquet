# Environments, databases and testing

Bannquet has two live environments. Each one talks to its own Neon database.

| | Production | Preview |
|---|---|---|
| Site | www.bannquet.com (Vercel production, builds from `main`) | `bannquet-git-<branch>-dcldev.vercel.app` (Vercel preview, every non-main push / PR) |
| Neon branch | `main` (`br-icy-waterfall-b7djctpq`) | `preview` (`br-curly-snow-b73nm5ro`) |
| Auth data (`neon_auth` schema) | main branch | preview branch (separate member accounts) |
| Vercel auth env | `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` on **production** (see `docs/auth-cutover.md`) | same auth keys on **preview** and **development**, plus `DATABASE_URL` for the preview branch |

Neon project: `hidden-cherry-64820503`. Vercel PR previews share the one `preview` branch. With the per-PR workflow switched on, each PR also gets its own migrated Neon branch (`preview/pr-<n>`).

## Local development
- Local dev (`npm run dev` on localhost) uses the **`preview` branch**, never `main`. `vercel env pull` gives you the development values, which point at `preview`.
- Production `BETTER_AUTH_URL` is the live site; do not point local dev at production. Local dev uses preview `DATABASE_URL` and `BETTER_AUTH_URL=http://localhost:3000`.
- Sign in locally with the preview test account (below), not a real member account.

## What is still shared with live
- **Vercel Blob** (photos): a photo uploaded on a preview is stored with the real photos. Delete test uploads.
- Everything else in Vercel env vars (`ADMIN_EMAIL`, USGS key, cookie secret) is the same in both.

## Production-only secrets
- **`SANITY_WEBHOOK_SECRET`**: verifies `POST /api/sync/sanity` from Tom’s Sanity project (`lee2r8sa/production`). Set on **production** only; previews do not receive live webhooks. Match the secret configured at [sanity.io/manage](https://www.sanity.io/manage).

## Data vs structure
- **Data never moves from preview to main.** Merging a PR carries code only.
- **Structure (tables, columns) is changed by migrations**, which live in `drizzle/` as SQL files and merge with the code. Each database has to have each migration run on it separately.

## Migrations (IMPORTANT)
Full flow, CI and the per-PR Neon branch: `docs/ci-and-migrations.md`.
- Migrations are versioned in `drizzle/` (journal covers all files) and applied with `npm run db:migrate -- --yes`, which only runs files the database has not recorded. `npm run db:status` shows what is pending.
- `preview` and `main` were migrated by hand from 0010 on, so each needs a **one-time baseline** (`--baseline 0034`, records the files as applied without running them) before the runner touches it. Never run a plain `db:migrate` against `main`.
- Workflow for a PR that changes the schema:
  1. `npm run db:generate`, review the SQL, commit the SQL, snapshot and journal.
  2. The PR's Neon branch (when switched on) gets the migration automatically; otherwise apply it to `preview` with `db:migrate`.
  3. At merge time the same SQL must reach `main` **before** the code that needs it ships, through the production process Jake approves.
- Cloud agents: write the migration file, apply it to `preview` through Neon and check it, then to `main`, and say in the PR exactly which SQL was applied. Production's log was baselined to 0035 on Dec 11, 2026 (schema compared with preview: identical).

## Preview sign-in
- Self-hosted Better Auth checks `BETTER_AUTH_URL` and optional `BETTER_AUTH_TRUSTED_ORIGINS`. Add each new PR preview host (`bannquet-git-<branch>-dcldev.vercel.app`) to `BETTER_AUTH_TRUSTED_ORIGINS` on preview if sign-in is refused.
- Preview URLs are behind Vercel login, so curl gets a 302. Test them in a signed-in browser.

## Standing test account
- Username `bqtester`, email `jake+bqtest@dcldev.com`, role `member`, approved. It exists **only on the `preview` branch**, never on `main`.
- Reuse it for every feature test instead of making and deleting accounts. The password is never committed. Jake's assistant keeps it on its own machine.
- Delete any test posts, routes, photos or `sign_in_attempts` rows after testing. Keep the account.

## Resetting the preview branch
- Don't reset after every merge. The preview only needs realistic data, not the latest data.
- Reset `preview` from `main` (Neon "reset from parent") only when:
  - a rejected PR left a table or column behind that `main` doesn't have, or
  - a feature needs recent real data.
- A reset wipes everything on `preview`, including the test account. After a reset:
  1. Recreate `bqtester` by signing up on a preview, then approve it on the preview `/admin` page (or set `role = 'member'` on the preview branch only).
  2. Re-check the trusted domains for the open preview.

## Never
- Never point a preview or a local dev setup at `main`, and never create test accounts on `main`.
- Never point local dev or preview `DATABASE_URL` at production `main`.
- Apply to `main` only after it ran clean on `preview`.
