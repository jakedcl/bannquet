# Catalog database

The public catalog (search, `/places`, `/peaks`, peak detail, station pages, freshwater/saltwater spot pages, map `?selected=`, nearest-station links) is stored in Postgres. Legacy JSON and TypeScript lists were copied in **once** with `npm run catalog:import`. After that, **edit the database** — the import does not run again on an already-seeded database, so repo files cannot overwrite catalog rows on deploy or CI.

## Tables

| Table | Holds |
| --- | --- |
| `catalog_places` | One row per real place or point (name, coordinates, state, region, land/water). |
| `catalog_entries` | Search/map surfaces with stable ids (`mountain:marcy`, `saltwater_spot:nj-…`), href, tags, `meta` (e.g. slim saltwater wire row), search text. |
| `catalog_poi` | The 170 curated **Points of Interest** on `/places`. |
| `catalog_mountain_peaks` | Challenge-list peaks tied to each mountain (bagging + list filters). |
| `catalog_webcams` | Full webcam config (embed URLs, terms, place/station links). Runtime pages and the weather map read this table — not `webcams.json`. |
| `catalog_blobs` | One-time snapshots for runtime config that used to live only in JSON: `mountain_weather_places`, `challenge_lists`, `challenge_groups`, `station_directory`, `station_locations`, `peak_place_pairs`. Pages read these via `getCatalogBlob()` — not from repo files. |

## One-time import

```
# preview / throwaway only — not production main without Jake
psql … -f drizzle/0037_catalog_core.sql
psql … -f drizzle/0038_catalog_blobs.sql
npm run catalog:import
```

`ALLOW_CATALOG_REIMPORT=1` clears and re-imports on a **throwaway** database only. Import pulls full saltwater GIS spot rows (`fetchSaltwaterGis`) and full freshwater board rows (direct fetch helpers in `scripts/catalog/freshwater-import.ts`, no Next `unstable_cache`).

Preview import (Dec 18, 2026) after full seed: **22,277** `catalog_entries` — **3,523** `saltwater_spot`, **17,151** `freshwater_spot`, plus mountains, peaks, stations, tide stations, etc. **`catalog_blobs`**: 7 keys.

## Webcams after go-live

- **Runtime** (`/weather/webcams`, place Live tab, station camera panels, weather map pins): `catalog_webcams` via `webcamCatalog()` / `findWebcam()`.
- **Search / map `?selected=`:** `catalog_entries` with `kind = webcam` (import copies ids and `meta.stillUrl` from the same source).
- **`config/mountain-weather/webcams.json`** is **not** a second runtime source. The app never reads it on requests. It is a **staging file**: edits there are copied into Postgres with `scripts/catalog/sync-webcams-to-prod.mjs` (or hand-written SQL). It also feeds `catalog:import` on **brand-new** databases and offline tools (`check:webcam-urls`, tests that use `webcamsFromFiles()`).
- **Adding a camera today (no admin UI):** edit JSON on a branch → merge → run `PROD_URL=… npx tsx scripts/catalog/sync-webcams-to-prod.mjs` against production (preview uses the same script with that branch’s `DATABASE_URL_UNPOOLED`). That step is **manual** until go-live adds an admin flow or CI job; deploy alone does not sync webcams. Long term, Jake’s copies can live only in SQL if he prefers to skip the file.

## Changing the catalog after go-live

Use SQL or an admin tool against `catalog_places`, `catalog_entries`, `catalog_poi`, `catalog_mountain_peaks`, `catalog_webcams`, and `catalog_blobs`. Examples:

- Rename a POI label: update `catalog_places.name` and/or `catalog_poi.display_name`, and `catalog_entries.name` for the relevant entry ids.
- Add a menu page to search: insert a `catalog_entries` row (`kind = menu_page`, `place_id` null).
- Adjust challenge list copy: update `catalog_blobs` key `challenge_lists` (or edit peaks via `catalog_entries` / `catalog_mountain_peaks`).

No redeploy is required for pure catalog text/href changes; cache tags `catalog` / `site-search` revalidate within an hour, or bump via deploy.

**Search:** `loadCommandSearchIndex` reads `catalog_entries` (+ community DB slices and backcountry map features). `/api/map/hub-search` and `loadSiteSearchIndex` slice the same index. Tide stations dedupe to one NOAA id per station at index build (`catalog/tide-command.ts`); re-import after `build-seed` tide changes drops legacy geojson tide duplicate rows.

**CI tests:** the `check` job migrates an empty PostGIS DB, runs `catalog:import` once, then unit tests with `BANNQUET_CATALOG_DIRECT=1` (direct Postgres reads, no `unstable_cache`). Runtime and previews always use the database when `DATABASE_URL` is set; there is no JSON catalog fallback in app code.

## Runtime file reads (inventory)

**Not used to serve catalog listings at runtime** (import / tests / offline tools only):

| Path | Role |
| --- | --- |
| `src/lib/catalog/import/*`, `scripts/catalog/*` | One-time seed from legacy files + live GIS/board fetches |
| `src/lib/mountain-weather/places-from-files.ts` | Sync copy of `places.json` for scripts and tests |
| `src/lib/catalog/import/challenges-from-files.ts` | Challenge JSON for import and tests |
| `config/challenges/*`, `config/mountains/list-pairs.json` | Same — import only |
| `config/mountain-weather/station-locations*.json` | Copied into `catalog_blobs` at import; runtime uses blob |
| `src/lib/mountain-weather/station-directory-build.ts` | Builds directory at import from `stations.ts` feed configs |

**Still read at runtime but not catalog content** (live feed / map geometry / UI helpers):

| Path | Why it remains |
| --- | --- |
| `src/lib/mountain-weather/stations.ts`, `snow-depth-stations.ts`, parsers | **How** to call each live station feed (NWS, coop, Compass, etc.) — not the station directory listing |
| `src/lib/mountain-weather/*-bindings*.json` (and bindings in code) | NWS grid/point keys, avalanche zones, sun paths for **live** forecast fetches on `/places/[slug]` |
| `config/mountain-weather/main-places.json` | Home dashboard **picker** ids (`MAIN_PLACE_IDS`), not the catalog index |
| `src/lib/maps/map-catalog-peaks.ts` | Hybrid map peak labels from `mountain_weather_places` blob via `/api/catalog/peak-labels` |
| Generated geojson / PMTiles (incl. R2 fishing & backcountry tiles) | Map shapes; not catalog rows |
| `src/lib/fishing/saltwater-places-load.ts` | Saltwater **board** payload (live tide/sensor links); spot **pages** use `catalog_entries.meta.wire` |
| Peak Finder `public/peak-finder/*` | Separate static product; not the site catalog |

Live readings (NWS, USGS, NOAA) are never stored as catalog truth.

## Database connections

`getDb()` prefers **`DATABASE_URL_UNPOOLED`**, then `DATABASE_URL`. That matches Vercel CI (migrations job often sets only unpooled) and avoids pooler issues during one-shot `catalog:import`. For normal app traffic on Vercel, either URL works; unpooled is slightly better for long imports; pooled is fine for request-scoped queries. **No production connection change is required** beyond ensuring both env vars stay set as today.

## Production (not done by agents)

1. Run `drizzle/0037_catalog_core.sql` and `drizzle/0038_catalog_blobs.sql` on Neon `main` (repair: migration 0036 was journaled but `catalog_items` was never created).
2. `npm run catalog:import` once with production `DATABASE_URL` (use `ALLOW_CATALOG_REIMPORT=1` only on empty catalog).
3. Deploy app that requires populated catalog + blobs (pages throw `CatalogUnavailableError` if missing).

Order: **SQL migrations → import → deploy**. Never run `npm run db:migrate` against live `main` per Jake; apply SQL by hand and journal.