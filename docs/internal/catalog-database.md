# Catalog database

The public catalog (search, `/places`, `/peaks`, peak detail, station pages, freshwater/saltwater spot pages, map `?selected=`, nearest-station links) is stored in Postgres. Legacy JSON and TypeScript lists were copied in **once** with `npm run catalog:import`. After that, the import does not run again on an already-seeded database. Deploy sync copies git webcam, places, challenge, and POI changes when the git fingerprint changes; other catalog rows are edited in the database.

## Tables

| Table | Holds |
| --- | --- |
| `catalog_places` | One row per real place or point (name, coordinates, state, region, land/water). |
| `catalog_entries` | Search/map surfaces with stable ids (`mountain:marcy`, `saltwater_spot:nj-…`), href, tags, `meta` (e.g. slim saltwater wire row), search text. |
| `catalog_poi` | The 170 curated **Points of Interest** on `/places`. |
| `catalog_mountain_peaks` | Challenge-list peaks tied to each mountain (bagging + list filters). |
| `catalog_webcams` | Full webcam config (embed URLs, terms, place/station links). Runtime pages and the weather map read this table — not `webcams.json`. Column `repo_fingerprint` tracks the last merged repo JSON snapshot per camera. |
| `catalog_peak_pairs` | `list-pairs.json` peak slug → forecast place id (Mountains index pairing). |
| `catalog_station_feeds` | Per-station feed wiring (coop, road, resort, snow-depth-only, etc.) for live station pages — not just `catalog_entries` search rows. |
| `catalog_station_locations` | Station map coordinates and hand-maintained “no pin” reasons. |
| `catalog_blobs` | Seven imported JSON snapshots for config that does not fit one row per place (see **Blobs vs rows** below). Pages read via `getCatalogBlob()` when normalized tables are empty (CI import still seeds both). |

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

- **Runtime** (pages, map, search): Postgres only — `catalog_webcams` and `catalog_entries` (`kind = webcam`). No JSON read on requests.
- **Authoring:** `config/mountain-weather/webcams.json` in git (Jake’s normal workflow). Merging to `main` and a Vercel deploy applies it to the database automatically.
- **Deploy sync:** `prebuild` runs `catalog:sync-webcams`, `catalog:sync-config-rows`, and `catalog:sync-git-catalog` when `DATABASE_URL` / `DATABASE_URL_UNPOOLED` is set (Vercel preview and production).
  - **Webcams:** each camera in the JSON gets a stable SHA-256 `repo_fingerprint`. When the fingerprint matches the database, deploy **skips** that camera (so edits made only in Postgres survive). When the JSON changes in git, the fingerprint changes and that camera is upserted into `catalog_webcams`, `catalog_places`, and `catalog_entries`. Rows with a null fingerprint and an existing DB row get the fingerprint backfilled from the current file **without** overwriting other columns (one-time bootstrap after migration 0040). **Never deletes** — cameras only in the database stay.
  - **Config rows:** peak pairs, station feeds, and station locations are upserted from repo configs on every deploy (feed wiring is not hand-edited in production today).
  - **Places, challenges, and POI:** `catalog:sync-git-catalog` copies git changes into the `mountain_weather_places` blob, the `challenge_lists` / `challenge_groups` blobs, mountain and peak `catalog_places` / `catalog_entries` / `catalog_mountain_peaks` rows, and `catalog_poi`. Each of those copies stores a SHA-256 `repo_fingerprint` of the git snapshot (migration `0041`). When the fingerprint still matches, deploy skips that blob or row so a hand edit in Postgres survives. When the matching git source changes, that copy is upserted. A null fingerprint is backfilled without overwrite when Postgres already matches git; if git and Postgres already differ, git is applied once so stale copies (for example curated POI names) catch up. **Never deletes** — rows only in the database stay. This is not a full `catalog:import`.
- **Why this is not “two sources of truth”:** The database is the only runtime catalog. Git files are versioned authoring input. Deploy applies file **changes**; request handlers never read JSON.
- **Offline tools:** `webcamsFromFiles()`, `check:webcam-urls`, and `catalog:import` on empty databases still use the same JSON. Per-PR Neon branches get `catalog:sync-webcams`, `catalog:sync-config-rows`, and `catalog:sync-git-catalog` after migrate in CI.

## Changing the catalog after go-live

Use SQL or an admin tool against `catalog_places`, `catalog_entries`, `catalog_poi`, `catalog_mountain_peaks`, `catalog_webcams`, and `catalog_blobs`. Examples:

- Rename a POI label: update `catalog_places.name` and/or `catalog_poi.display_name`, and `catalog_entries.name` for the relevant entry ids.
- Add a menu page to search: insert a `catalog_entries` row (`kind = menu_page`, `place_id` null).
- Adjust challenge list copy: update `catalog_blobs` key `challenge_lists` (or edit peaks via `catalog_entries` / `catalog_mountain_peaks`).

No redeploy is required for pure catalog text/href changes; cache tags `catalog` / `site-search` revalidate within an hour, or bump via deploy.

**Search:** `loadCommandSearchIndex` reads `catalog_entries` (+ community DB slices and backcountry map features). `/api/map/hub-search` and `loadSiteSearchIndex` slice the same index. Tide stations dedupe to one NOAA id per station at index build (`catalog/tide-command.ts`); re-import after `build-seed` tide changes drops legacy geojson tide duplicate rows.

**CI tests:** the `check` job migrates an empty PostGIS DB, runs `catalog:import -- --offline` once (repo data only, no live fishing servers), then unit tests with `BANNQUET_CATALOG_DIRECT=1` (direct Postgres reads, no `unstable_cache`). Runtime and previews always use the database when `DATABASE_URL` is set; there is no JSON catalog fallback in app code.

## Blobs vs rows (what overlaps)

| Blob key | Overlaps table rows? | Why the blob stays |
| --- | --- | --- |
| `mountain_weather_places` | Yes — ~90 forecast places also have `catalog_entries` / `catalog_places` | Full `places.json` shape (zones, bindings keys, copy) for peak-label GeoJSON and loaders that still expect the file layout |
| `station_directory` | Yes — ~367 `weather_station` entries | **Runtime:** `catalog_station_feeds` when populated (deploy sync). Blob kept for import parity and empty-db fallback. |
| `station_locations` / `station_location_none` | Partial — same station ids | **Runtime:** `catalog_station_locations` when populated. Blobs kept for import parity and fallback. |
| `challenge_lists` / `challenge_groups` | Yes — peaks in `catalog_mountain_peaks` and `peak` entries | List definitions (slugs, groupings) for challenge UI beyond flat entry rows |
| `peak_place_pairs` | Yes — paired peaks/places | **Runtime:** `catalog_peak_pairs` when populated. Blob kept for import parity and fallback. |

Webcams are **not** in blobs; they use `catalog_webcams` only. Remaining blobs are rich JSON shapes or list metadata not yet modeled as one row per entity.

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