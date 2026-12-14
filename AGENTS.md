# AGENTS.md — bannquet

Weather, trip posts, peaks challenges, trips, and a map for a Northeast hiking crew (Adirondacks, Catskills, Gunks, Greens, Whites, Maine). Live at www.bannquet.com.

What is done, in progress, next and later, plus the decisions already made: see [docs/internal/roadmap.md](docs/internal/roadmap.md). Update it in the same PR as the work.

## Stack
- Next.js 16.3 (App Router), React 19.2, TypeScript, Tailwind CSS 4, MapLibre GL 6. Motion is CSS only.
- Neon Postgres + Drizzle ORM 0.45 (PostGIS). Self-hosted Better Auth (`better-auth` + `neon_auth` schema). Vercel Blob for photos.
- Weather is the NWS API. Fishing uses USGS Water Data. Map tiles are free (OpenFreeMap, USGS, AWS Terrarium); no paid map APIs.
- Vercel (builds on push). Local checks: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

## Layout
- `src/app/` routes incl. `peaks/`, `trips/`, `map/` (hub plus `map/community`, `map/weather`, `map/fishing`, `map/backcountry`; registry in `src/lib/maps/map-types.ts`), `weather/`, `fishing/`, `community/`, `admin/`, `user/[username]`, `api/`.
- **Map system:** `/map` is the hub (four map buttons plus global Find). Each map at `/map/community`, `/map/weather`, `/map/fishing`, and `/map/backcountry` uses `MapLayersPanel` (Topo / Satellite / Hybrid only, 3D beside the stack control), bottom-left `MapLegend` (row toggles with per-map localStorage), and on-map search scoped via `MapProfileHubSearch` (community keeps list search + legend filters). Legend rows come from `src/lib/maps/*-map-legend.ts`. Weather has three kinds of control (points you tap, one shaded area, one background picture; `src/lib/maps/objects/weather-controls.ts`), fishing has eight rows by meaning, backcountry has one Trails row, and community shows pin kinds as filter chips. **Every map popup is the shared `MapPopupCard`** (`src/components/map/`), opened with `openMapPopup` from a `MapPopupModel` (`src/lib/maps/popup-model.ts`): kind label, the one reading with its Measured/Forecast/Predicted tag and age, source credit, and related links from `relatedLinks` (`src/lib/maps/related-links.ts`, config only, no database reads). Build new popups that way, not with hand-written HTML. Shared base mode: `src/lib/maps/map-base-mode.ts` (`bannquet:map-base-mode`, migrates `bannquet:weather-map-basemap`). Legacy `/map?…` and `/weather/map` redirects: `src/lib/maps/legacy-redirects.ts`. All map code lives in `src/lib/maps/`: `layers/` (fishing and backcountry MapLibre layers and legends), `objects/` (map objects, weather legend and paint), and the shared `map*.ts` files (styles, views, depth, explore).
- **Map overlay slots (all four maps):** every overlay goes into `MapOverlayLayout` (`src/components/map/MapOverlayLayout.tsx`); positioning and z-index live only in `src/app/styles/map-overlay.css` (tokens `--map-z-*`, `--map-gap`, `--map-control-size`, `--map-sheet-h`). Slots: `notices` (top-left status text such as "Zoom in for access sites", use `MapNotice`), `controls` (top-right column: `MapZoomControls`, `MapLayersButton`, `MapThreeDButton`), `layersPanel` (phone: first item of the bottom stack; desktop: drops down under the controls), `legend` (bottom stack), `dock` (replay controls, pile strip), `sheet` (phone search sheet, `MapSheet`), `preview` (bottom-left static map on location pages; content pages use `.page-map-preview` / `PageMapPreview`, never a live MapLibre map). The bottom stack stacks upward from just above the sheet, so nothing sits under it. Rules: never use `absolute`/`fixed`/`z-*` in a map screen or panel (add a slot instead; `src/lib/maps/overlay-layout.test.ts` checks the map files); on phones only one primary panel (Layers or Legend) is open at a time and raising the search sheet closes them (`useMapOverlayPanels`, rules in `src/lib/maps/overlay-layout.ts`); the legend is a compact chip on phones, open/closed saved per map in `bannquet:map-legend-open:<mapId>` (checked rows stay in `bannquet:map-legend:<mapId>`); search results are whole-row buttons that fly the map (`MapProfileHubSearch`), the desktop sidebar is `.map-sidebar` (280–320px).
- Peak Finder (`/peak-finder`) is public and has no database. Peaks are static files in `public/peak-finder/`, logic is `src/lib/peak-finder/`, and `scripts/peak-finder/` rebuilds the chunks. Terrain is fetched in the browser from AWS Terrain Tiles.
- `src/db/schema.ts` (Drizzle schema) and `drizzle/` (SQL migrations). `src/lib/` domain logic with `*.test.ts` beside it. `src/proxy.ts`.
- `config/mountain-weather/places.json` (90-place catalog; adding a place is a data change), `config/mountain-weather/region-map.json` (NY/VT/NH/ME map bounds and picker tones), `config/challenges/` (peak lists), `config/packing-templates.json`.
- `API_DOCUMENTATION.md` covers weather endpoints.
- **Freshwater fishing dashboard** (`/fishing/freshwater`): shared row model in `src/lib/fishing/fishing-waters.ts`; each state PR adds a `*-waters.ts` loader that maps official GIS/board data into rows with `lat`/`lon` and stable ids. NY uses `ny-waters-dec.ts`; Vermont uses `vt-waters.ts` (same VT ANR layers as the map). No invented values; link-only where the source has no table. See `docs/fishing/DASHBOARDS.md`.

## Commands
- `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm test` (runs every `src/**/*.test.ts` and `scripts/**/*.test.ts` except `*.live.test.ts`, via `scripts/run-tests.mjs`, so new tests are picked up automatically; no network calls — tests that hit live servers are named `*.live.test.ts` and run by hand with `npm run test:live`), `npm run check:ui` (fails on raw colors in components), `npm run shots` (Playwright screenshots; see `docs/internal/ui-system.md`).
- `npm run db:generate` (SQL from schema), `npm run db:status` (what is pending), `npm run db:migrate -- --yes` (apply pending; on production only after it ran clean on preview). Flow and CI: `docs/ci-and-migrations.md`.

## UI
- Design values live in `src/app/styles/tokens.css`; shared looks in `components.css`. Use `Button`, `Card`, `Notice`, `Tag`, `PageHero` and friends from `src/components/hub`, never raw hex, `retro-*` or arbitrary color classes (`npm run check:ui` enforces it). Where to change what: `docs/internal/ui-system.md`.
- No bottom tab bar; one menu (`MENU_SECTIONS` in `src/lib/sections.ts`) reaches every page: **Mountains** (`/weather`, whose landing page is the Mountains list; also Forecasts, Alerts, Stations, Snow, Avalanche, Radar, Webcams, the weather map and Peak Finder), **Fishing**, **Map** and **Community**. Sources is a footer link. Header section dropdowns (`HeaderSectionNav`) list each section's pages, and the header search (`/api/search`, one cached index of mountains, stations, gauges, pins, routes, members and menu pages) finds anything. **Community** groups Posts, Photos, Chat, Members, Pins, Routes, and Peaks; there is no separate top-level Peaks row. There is no brown section sub-nav bar under the header. Back goes up one level (`pageTrail`).

## Gotchas
- `DATABASE_URL` is the pooled Neon URL (`-pooler`); `DATABASE_URL_UNPOOLED` is the direct one.
- **Read `docs/environments.md` before any DB, auth or preview work.** In short: Vercel previews and local dev use the Neon `preview` branch (its own data and auth rows in `neon_auth`), and only production uses `main`. Migrations are versioned in `drizzle/` and applied with `npm run db:migrate`; each PR gets its own Neon branch when that is switched on (`docs/ci-and-migrations.md`). Cloud agents may apply a reviewed migration through the Neon connection (Jake approved, Dec 11, 2026): preview first, check it, then production, and say in the PR what was applied. Production's migration log is baselined (36 rows). Test with the standing `bqtester` account on preview only. Blob is still shared with live.
- New sign-ups can read but can't post until approved on `/admin`; invite links skip that. `ADMIN_EMAIL` (comma-separated) are admins.
- **Edits and deletes:** the author or an admin. Show controls with `canEditOwned`/`canDeleteOwned`; enforce in SQL with `(admin or <owner column> = actor id)`. An edit never changes the owner column. Admins don't edit other people's accounts or settings.
- Old links redirect in `next.config.ts`: `/trips` and `/trip-reports` to `/posts`, `/trips/new` to `/upload?kind=post`, `/mountain-weather` to `/weather`, `/conditions`, `/weather/conditions`, and `/weather/extremes` to `/weather/stations`, `/weather/credits`, `/weather/sources`, `/fishing/sources` and `/fishing/data-sources` to the tabs of `/sources`, `/weather/maps` to `/weather/radar`, `/fishing/stocking` to `/fishing/freshwater?tab=stocking`, `/hikers/<u>` to `/user/<u>`, `/weather/map` to `/map/weather`, and legacy `/map?…` deep links to the right `/map/<type>` (see `src/lib/maps/legacy-redirects.ts`). Keep those redirects. **`/pins` and `/routes` are public list pages** (not redirects).
- **Database transfer is capped (Neon free plan, 5 GB/month), and crawlers hit item pages.** Item-page maps (`loadMapDataNear` in `src/lib/posts.ts`) read only an 8 km radius, the nearest 15 routes / 60 pins / 30 photos, with ~22 m lines, and the read is cached under `MAP_TAG` for an hour (only a viewer who owns a hidden-ends route gets an uncached, private read). The community feed and `listCommunityPins`/`listCommunityRoutes` are cached the same way and must stay under Next's 2 MB cache entry limit. Keep new map or list reads bounded and cached the same way.
- **Neon compute is capped too (Free plan, 100 CU-hours a month; the database sleeps only after 5 idle minutes).** Any read that runs more often than every ~5 minutes, even a tiny one, keeps it awake all day; a monitor loading `/` every minute makes that worse. Signed-out item pages (`/pins/[id]`, `/routes/[id]`, `/photos/[id]`) read through `src/lib/public-reads.ts` (a week, dropped by `bumpMapCache()`), so any new write that changes what they show must call `bumpMapCache()`. Point uptime monitors at `/api/ping` (no database), not `/` or `/api/health`.
- **Sources:** Jake has permission for every data source the site uses (it is a personal site for him and his friends). Never hold back, drop or hide a source over licensing or terms, and don't write notes about who was asked or what they said. Credit each source on `/sources`.
- Weather pages must work with no keys.
- Place pages' **Live** tab (was Measured; `?tab=measured` still opens it) picks stations by distance and elevation in `src/lib/mountain-weather/place-stations.ts`, read through the Stations table's loader. Rules and how to change them: `docs/internal/live-tab.md`. Station locations: `config/mountain-weather/station-locations*.json` (rebuild with `scripts/mountain-weather/build-station-locations.ts`).
- **Longitude field names:** App TypeScript and map-facing types use `lng`. Raw config JSON, external API payloads (NWS, USGS, station locations, fishing row loaders), and GeoJSON coordinate arrays stay `lon` / `[lon, lat]`; adapt at load boundaries (e.g. `mountainPlaceFromJson`, `loadFishingMapLayerData`).
- **Route privacy:** a route with `hide_ends` loses its first and last ~400 m for everyone but its owner. Any query that sends route geometry to a page must go through `routeCutSql`/`shownLineSql` in `src/lib/route-privacy-sql.ts`, never `t.line` directly.
- **Images:** Bannquet does not use Vercel Image Optimization (`next/image` with `unoptimized` on Blob and NWS URLs). Uploads get a browser-made ~480px JPEG thumb in Blob (`photos.thumb_url`); small UI uses that thumb. Legacy photos without `thumb_url` still fall back to Vercel resizing.

## Working with multiple agents
One draft pull request per phase, on one branch. Before you start, read this file, `HANDOFF.md` if it is present, and the newest handoff comment on the open PR for this branch.

Do exactly the Next ask in that comment. End each turn with a PR comment that uses these headings:

- **Done** — what you changed
- **Checked** — what you verified, including a Vercel share link to the preview (previews need a login; a share link lasts about 23 hours)
- **Open** — anything still unclear
- **Next** — Who and Ask

Never merge. Only Jake says when to merge. Squash-only, and do not add co-author lines. Do not put secrets in comments. If you are blocked or the plan is wrong, comment and stop.

Run lint, typecheck, tests, and build before every push. Keep the work at $0 with no paid plans (a paid plan needs Jake's approval). Data sources stay free and public: no paid data APIs (no OpenSnow, paid air-quality APIs and the like). Free-tier developer services that need an API key, such as Sentry or an AI model, are allowed (Jake, Dec 3, 2026); keep keys in env vars, never in the repo. Map layer toggles (by legend group) are allowed; do not add unrelated product toggles or checkboxes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
