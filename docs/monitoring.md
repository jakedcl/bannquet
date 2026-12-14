# Monitoring

Error tracking, structured logs, a health route, and a free uptime check. Nothing here pages anyone until the steps at the end are done. Sentry stays off until its env vars are set, so builds and preview deploys work without them.

## Sentry (errors)

The Next.js SDK is wired for the browser, the Node server, and the Edge runtime (`src/instrumentation-client.ts`, `src/sentry.server.config.ts`, `src/sentry.edge.config.ts`). Source maps upload during `next build` only when `SENTRY_AUTH_TOKEN` is present; a missing or failed upload does not fail the build.

Events are scrubbed of PII: emails, cookies, auth headers, request bodies, query strings, and user email / IP / username. Session Replay, the feedback widget, and performance tracing are off to stay on the free tier.

### Turn it on

1. Create a free account at [sentry.io](https://sentry.io) and a **Next.js** project (for example `bannquet`).
2. Copy the DSN from the project settings (Client Keys / DSN).
3. Create an organization auth token with source-map upload permission ([Auth Tokens](https://sentry.io/settings/auth-tokens/)).
4. In the Vercel project, add these environment variables to **Production** and **Preview**:

   | Variable | Where it is used |
   | --- | --- |
   | `NEXT_PUBLIC_SENTRY_DSN` | Browser, and as a fallback on the server. The DSN is public; this is the one that actually turns Sentry on. |
   | `SENTRY_DSN` | Optional server/edge-only copy of the same DSN. |
   | `SENTRY_ORG` | Org slug, for source maps. |
   | `SENTRY_PROJECT` | Project slug, for source maps. |
   | `SENTRY_AUTH_TOKEN` | Secret. Upload source maps at build time. Set this on Production (and Preview if you want maps there too). |

   Environment is taken from `VERCEL_ENV` (`production` / `preview`) unless you set `SENTRY_ENVIRONMENT`. The release is the git commit (`VERCEL_GIT_COMMIT_SHA`).
5. Redeploy. In Sentry, turn on **email alerts for new issues** (Alerts → Issue alert, action: Send a notification, when: a new issue is created).
6. Optional check: visit a page, trigger a test error in a preview, and confirm the event appears with a readable stack.

Until step 4 is done, `Sentry.init` runs with `enabled: false` and the site behaves as it does today.

## Structured logs

`src/lib/log.ts` prints one JSON line per event (`ts`, `level`, `msg`, plus fields). Emails and secret-looking keys are redacted. Query strings are stripped from URLs.

`outsideFetch` (NWS, USGS, DEC, NOAA, and the other upstreams that already go through it) logs `upstream_failure` on a non-OK response or a thrown error, with `source`, `url`, `status`, and `durationMs`. Those lines show up in Vercel runtime logs. There is no paid log service.

Parse failures in the mountain-weather source readers use the same logger via `logMountainWeatherSourceError`.

## Health route

`GET /api/health` returns JSON like:

```json
{
  "ok": true,
  "checkedAt": "2026-12-03T23:30:00.000Z",
  "cached": false,
  "checks": {
    "database": { "ok": true, "durationMs": 12 },
    "nws": { "ok": true, "status": 200, "durationMs": 180 },
    "usgs": { "ok": true, "status": 200, "durationMs": 90 },
    "dec": { "ok": true, "status": 200, "durationMs": 200 },
    "coops": { "ok": true, "status": 200, "durationMs": 150 }
  }
}
```

The HTTP status is **503** only when the database check fails, and **200** when the app can reach the database (even if a feed is down). Feed failures still set `"ok": false` in the body.

Each feed is pinged with a 4 second timeout, in parallel, and the body is not downloaded. The result is cached in memory for 60 seconds, and the response is also `s-maxage=60`, so the check does not hammer NWS, USGS, DEC, or NOAA.

## Uptime monitors (Sentry, UptimeRobot, Better Stack)

Point them at `GET /api/ping`: it answers `ok` with no database read and no weather fetch. `/` runs the weather loads and the recent-posts read, and `/api/health` queries Neon; Neon's free plan sleeps only after 5 idle minutes and caps compute at 100 CU-hours a month, so a monitor on either one keeps it awake all day.

## Uptime check (GitHub Actions)

`.github/workflows/uptime.yml` runs every 15 minutes on `main` (and can be run by hand). It has no new account and no paid service. It calls `https://www.bannquet.com/api/health` via `scripts/check-production-health.mjs`.

- If the database or any feed is down, the workflow **fails** (visible on the Actions tab) and opens or updates a GitHub issue titled **Production health check failed**, labeled `uptime`.
- If the failing set changes, it adds a comment. If the same feeds are still down, it only updates the issue body, so you are not spammed every 15 minutes.
- When the check is healthy again, it comments and closes the issue.

GitHub cron is often a few minutes late. That is fine for this.

You can also point a free UptimeRobot or Better Stack monitor at `/api/health` later if you want SMS or a status page. It is not required.

After this ships to production, run the **Uptime** workflow once by hand (Actions → Uptime → Run workflow) to confirm a green check. If a feed is actually down at that moment, the issue it opens is real.
