# Catalog database

The public catalog (search, Conditions Places tab, home and `/places/[slug]` place picker, `/peaks`, peak detail, station pages, the live Stations fetch list, tide station pages, the Conditions Tides tab, nearest-tide links, saltwater spot pages, freshwater/saltwater listings, map `?selected=`, weather-map place and station pins, map Peaks pins, popup related links, webcam availability checks, camera coordinates, nearest-station links) is stored in Postgres. Community posts, photos, pins, and routes stay on their own tables. They are not catalog rows. Legacy JSON and TypeScript lists were copied in **once** with `npm run catalog:import`. After that, **edit the database** for rows that deploy does not rewrite. The import does not run again on an already-seeded database. Deploy sync copies git webcam, places, challenge, and POI changes when the git fingerprint changes.

Deploy is not a full re-import. Vercel `prebuild` runs `catalog:sync-webcams`, `catalog:sync-config-rows`, and `catalog:sync-git-catalog` when a database URL is set. Those jobs upsert webcams (when a camera’s git fingerprint changes), station feeds, station locations, and peak pairs, and they copy git changes into the `mountain_weather_places` blob, the challenge blobs, mountain and peak rows, and `catalog_poi` when the matching git fingerprint changes. A matching fingerprint leaves a hand edit in Postgres in place.

The database is the catalog for the loaders listed under **Reads Postgres at runtime**. Page and map runtime paths no longer import `places-from-files`, the generated peaks GeoJSON snapshot, or the other leftover file readers those pages used. A few git files remain for import, tests, scripts, live feed wiring, and the cases listed under **Still reads git files at runtime**.

## Tables

| Table | Holds |
| --- | --- |
| `catalog_places` | One row per real place or point (name, coordinates, state, region, land/water). |
| `catalog_entries` | Search/map surfaces with stable ids (`mountain:marcy`, `saltwater_spot:nj-…`), href, tags, `meta` (e.g. slim saltwater wire row), search text. |
| `catalog_poi` | The curated **Points of Interest** for the Conditions Places tab (`/?tab=places`). `/places` redirects there. |
| `catalog_mountain_peaks` | Challenge-list peaks tied to each mountain (bagging + list filters). Map Peaks pins, weather-place popup badges, and Cmd+K mountain list shorts read this table. |
| `catalog_webcams` | Full webcam config (embed URLs, terms, place/station links). Webcam pages, place/station camera lists, weather-map webcam pins, availability checks, camera coordinates, and Cmd+K webcam stills read this table. Column `repo_fingerprint` tracks the last merged repo JSON snapshot per camera. |
| `catalog_peak_pairs` | `list-pairs.json` peak slug → forecast place id. Place-page pairing (`pairedPlaceId` in `mountains.ts`) reads this table when it has rows. Map Peaks pairing and Cmd+K search pairing read this table. |
| `catalog_station_feeds` | Per-station feed wiring (coop, road, resort, snow-depth-only, etc.) for live station pages and the live Stations fetch list — not just `catalog_entries` search rows. If this table is empty, the Stations load throws `CatalogUnavailableError`. There is no JSON fallback on that path. |
| `catalog_station_locations` | Station map coordinates and hand-maintained “no pin” reasons. |
| `catalog_blobs` | Seven imported JSON snapshots for config that does not fit one row per place (see **Blobs vs rows** below). Place pages, challenge lists, and peak-label GeoJSON read blobs through `getCatalogBlob()`. Station feeds, station locations, and peak pairs use blobs only when the matching normalized table is empty. |

## One-time import

```
# preview / throwaway only — not production main without Jake
psql … -f drizzle/0037_catalog_core.sql
psql … -f drizzle/0038_catalog_blobs.sql
npm run catalog:import
```

`ALLOW_CATALOG_REIMPORT=1` clears and re-imports on a **throwaway** database only. Import pulls full saltwater GIS spot rows (`fetchSaltwaterGis`) and full freshwater board rows (direct fetch helpers in `scripts/catalog/freshwater-import.ts`, no Next `unstable_cache`). Freshwater import stores `meta.wire` with the static board fields, one catalog row per board id. GIS and stocking hrefs open the fishing map; USGS gauges keep `/fishing/[site]`. Existing databases refresh that wire with `npm run catalog:refresh-fishing-catalog` (preview / localhost only). Stored GIS hrefs refresh with `npm run catalog:refresh-freshwater-hrefs` (preview / localhost only). Those jobs do not rewrite saltwater `salinityClass`.

Preview import (Dec 18, 2026) after full seed: **22,277** `catalog_entries` — **3,523** `saltwater_spot`, **17,151** `freshwater_spot`, plus mountains, peaks, stations, tide stations, etc. **`catalog_blobs`**: 7 keys.

## Webcams after go-live

- **Runtime pages, place/station camera lists, weather-map webcam pins, availability checks, and camera coordinates:** Postgres `catalog_webcams` (`webcamCatalog` in `src/lib/catalog/load-webcams.server.ts`). Search rows for cameras also live in `catalog_entries` (`kind = webcam`). A camera with no lat/lon of its own uses `catalog_station_locations`. If `catalog_webcams` is empty or the database is missing, those loaders throw `CatalogUnavailableError` (or `getDb()` throws). There is no JSON fallback.
- **Still on git for tests:** the offline command-search helper fills webcam still URLs with `findWebcamInFiles`. Runtime Cmd+K uses catalog still URLs.
- **Authoring:** `config/mountain-weather/webcams.json` in git (Jake’s normal workflow). Merging to `main` and a Vercel deploy applies changed cameras to the database automatically.
- **Deploy sync:** `prebuild` runs `catalog:sync-webcams`, `catalog:sync-config-rows`, and `catalog:sync-git-catalog` when `DATABASE_URL` / `DATABASE_URL_UNPOOLED` is set (Vercel preview and production).
  - **Webcams:** each camera in the JSON gets a stable SHA-256 `repo_fingerprint`. When the fingerprint matches the database, deploy **skips** that camera (so edits made only in Postgres survive). When the JSON changes in git, the fingerprint changes and that camera is upserted into `catalog_webcams`, `catalog_places`, and `catalog_entries`. Rows with a null fingerprint and an existing DB row get the fingerprint backfilled from the current file **without** overwriting other columns (one-time bootstrap after migration 0040). **Never deletes** — cameras only in the database stay.
  - **Config rows:** peak pairs, station feeds, and station locations are upserted from repo configs on every deploy (feed wiring is not hand-edited in production today).
  - **Places, challenges, and POI:** `catalog:sync-git-catalog` copies git changes into the `mountain_weather_places` blob, the `challenge_lists` / `challenge_groups` blobs, mountain and peak `catalog_places` / `catalog_entries` / `catalog_mountain_peaks` rows, and `catalog_poi`. Each of those copies stores a SHA-256 `repo_fingerprint` of the git snapshot (migration `0041`). When the fingerprint still matches, deploy skips that blob or row so a hand edit in Postgres survives. When the matching git source changes, that copy is upserted. A null fingerprint is backfilled without overwrite when Postgres already matches git; if git and Postgres already differ, git is applied once so stale copies (for example curated POI names) catch up. **Never deletes** — rows only in the database stay. This is not a full `catalog:import`.
  - **Retired rows:** the same script removes the POI, search, list-peak and pairing rows of places in `RETIRED_PLACE_IDS` and of river gauges that no longer stand for a place. `catalog_places` rows and anything else that exists only in Postgres stay.
  - **Still not rewritten by deploy sync:** the `station_directory`, `station_locations`, `station_location_none`, and `peak_place_pairs` blobs. Those change only on `catalog:import` (or a direct SQL edit). The matching normalized tables are upserted by `catalog:sync-config-rows`.
- **Git files and the database:** Git files remain versioned authoring input. Deploy applies some file **changes** into Postgres. Page and map loaders listed under **Reads Postgres at runtime** read the database. Remaining git reads are listed under **Still reads git files at runtime**.
- **Offline tools:** `webcamsFromFiles()`, `webcamOperatorUrls()`, `check:webcam-urls`, and `catalog:import` on empty databases still use the same JSON. Per-PR Neon branches get `catalog:sync-webcams`, `catalog:sync-config-rows`, and `catalog:sync-git-catalog` after migrate in CI.

## Changing the catalog after go-live

Use SQL or an admin tool against `catalog_places`, `catalog_entries`, `catalog_poi`, `catalog_mountain_peaks`, `catalog_webcams`, and `catalog_blobs`. Examples:

- Rename a POI label: update `catalog_places.name` and/or `catalog_poi.display_name`, and `catalog_entries.name` for the relevant entry ids.
- Add a menu page to search: insert a `catalog_entries` row (`kind = menu_page`, `place_id` null).
- Adjust challenge list copy: update `catalog_blobs` key `challenge_lists` (or edit peaks via `catalog_entries` / `catalog_mountain_peaks`). Challenge UI reads those blobs. `/api/maps/challenge-peaks` reads peak entries, `catalog_mountain_peaks`, and `catalog_peak_pairs`. Related-link peak lookup reads the same challenge-list blob.
- Change a forecast place’s coordinates or copy: update the `mountain_weather_places` blob. Place pages, weather-map place pins, weather-map AVG example places, backcountry/community page-preview pins, and popup related links read that blob. The home/place picker reads `catalog_poi` (same rows as `/?tab=places`). Challenge-peak forecast links use that blob for paired and nearest places.

No redeploy is required for pure catalog text/href changes that the page actually reads from Postgres; cache tags `catalog` / `site-search` revalidate within an hour, or bump via deploy. A git edit to `places.json` or challenge JSON updates the matching blobs on the next deploy when the git fingerprint changes. A blob-only edit does not update the handlers that still import the git files. A hand edit in Postgres survives until that git source changes.

**Search:** `loadCommandSearchIndex` reads `catalog_entries` (+ community DB slices and backcountry map features). `/api/map/hub-search` and `loadSiteSearchIndex` slice the same index. Freshwater GIS and stocking hits open the fishing map (`/map?…&selected=`). USGS gauge hits open `/fishing/[site]`. After the catalog rows load, `catalog/tide-command.ts` uses `paired-peak-command.ts` with `catalog_peak_pairs`, challenge-list shorts, and `catalog_mountain_peaks`, plus `coops-tide-catalog.ts` (the CO-OPS fixture) to drop paired peaks and fill tide-station subtitles. Tide stations dedupe to one NOAA id per station at index build; re-import after `build-seed` tide changes drops legacy geojson tide duplicate rows. If the pairing catalog read fails, `/api/search` returns 503 with an empty list. Existing databases pick up stored GIS hrefs with `catalog:refresh-freshwater-hrefs`. Community search slices read the shared loaders in **Community stays on its own tables**, not `catalog_entries`.

**CI tests:** the `check` job migrates an empty PostGIS DB, runs `catalog:import -- --offline` once (repo data only, no live fishing servers), then unit tests with `BANNQUET_CATALOG_DIRECT=1` (direct Postgres reads, no `unstable_cache`). Runtime and previews use the database when `DATABASE_URL` is set for the loaders in **Reads Postgres at runtime**. There is no automatic JSON fallback inside those loaders. Remaining git reads are listed under **Still reads git files at runtime**.

## Blobs vs rows (what overlaps)

| Blob key | Overlaps table rows? | Runtime today |
| --- | --- | --- |
| `mountain_weather_places` | Yes — ~90 forecast places also have `catalog_entries` / `catalog_places` | **Place pages, `allMountainPlaces()`, weather-map AVG example places, backcountry/community page-preview pins, and `/api/catalog/peak-labels`** read this blob through `src/lib/mountain-weather/places.ts`. Deploy refreshes this blob when the git fingerprint of `places.json` changes. |
| `station_directory` | Yes — ~403 `weather_station` entries | **Runtime:** `catalog_station_feeds` when populated (deploy sync). Blob is the empty-table fallback. Weather-map station pins read this directory. |
| `station_locations` / `station_location_none` | Partial — same station ids | **Runtime:** `catalog_station_locations` when populated (deploy sync). Blobs are the empty-table fallback. Weather-map station pins and `webcamPosition` read this table. |
| `challenge_lists` / `challenge_groups` | Yes — peaks in `catalog_mountain_peaks` and `peak` entries | **Challenge UI** (`src/lib/challenges.ts`) reads these blobs. Map Peaks GeoJSON uses the challenge-list blob only to keep the same summit order. Related-link nearest peaks read the challenge-list blob. Search extras read list shorts from that blob. Deploy refreshes these blobs when the git fingerprint of the challenge JSON changes. |
| `peak_place_pairs` | Yes — paired peaks/places | **Runtime:** `catalog_peak_pairs` when populated (`mountains.ts`). Blob is the empty-table fallback. Map Peaks pairing and Cmd+K search pairing read `catalog_peak_pairs` with no file fallback. |

Webcams are **not** in blobs; pages read `catalog_webcams`. Remaining blobs are rich JSON shapes or list metadata not yet modeled as one row per entity.

## Reads Postgres at runtime

| Loader | What it reads |
| --- | --- |
| `src/lib/catalog/load.ts` `loadCatalogItems` | `catalog_entries` (search, map detail, catalog listings) |
| `src/lib/catalog/load-poi.ts` | `catalog_poi` joined to `catalog_places` (Conditions Places tab) |
| `src/lib/places-directory.ts` `loadHomePlaceSelectorRows()` | Same cached `catalog_poi` read, reordered to the picker sequence. File-built rows are the order template and the fallback when the database is missing or unreachable. |
| `src/lib/mountain-weather/places.ts` | `catalog_blobs` key `mountain_weather_places` (place pages, home place body, peak labels, weather-map place pins) |
| `src/lib/challenges.ts` | `challenge_lists` / `challenge_groups` blobs |
| `src/lib/mountains.ts` | places blob, challenge blobs, `catalog_peak_pairs` (blob fallback) |
| `src/lib/mountain-weather/station-directory.ts` | `catalog_station_feeds` (blob fallback) |
| `src/lib/mountain-weather/station-fetch-list.server.ts` | Live Stations fetch list: `catalog_station_feeds`. Does not call `loadCatalogItems()`. Empty table or missing database throws `CatalogUnavailableError`. No JSON or blob fallback. |
| `src/lib/mountain-weather/station-locations.ts` | `catalog_station_locations` (blob fallback) |
| `src/lib/maps/objects/weather-map-catalog.server.ts` | Places blob via `allMountainPlaces()`, `catalog_station_feeds`, `catalog_station_locations`, `catalog_webcams`, and `catalog_mountain_peaks` list shorts for weather-place popup badges. Does not call `loadCatalogItems()`. |
| `src/lib/maps/challenge-peaks-catalog.server.ts` | `/api/maps/challenge-peaks`: `catalog_entries` kind `peak` joined to `catalog_places`, `catalog_mountain_peaks`, and `catalog_peak_pairs`. Does not call `loadCatalogItems()`. |
| `src/lib/maps/related-links-catalog.server.ts` | Popup nearest mountain and peak links: `mountain_weather_places` blob and challenge-list peaks. Served to maps from `/api/catalog/related-links`. Does not call `loadCatalogItems()`. |
| `src/lib/catalog/peak-pairing-catalog.server.ts` | Cmd+K peak pairing: `catalog_peak_pairs`, challenge-list shorts, and `catalog_mountain_peaks`. Does not call `loadCatalogItems()`. |
| `src/lib/catalog/load-webcams.server.ts` | `catalog_webcams` |
| `src/lib/mountain-weather/webcam-availability.server.ts` | Availability map for place, station, and webcam pages: `webcamCatalog()`. Does not call `loadCatalogItems()`. |
| `src/lib/mountain-weather/place-webcams.ts` `webcamPosition` | Camera pin from the catalog webcam row, else `catalog_station_locations`. |
| `src/lib/catalog/load-saltwater-spot.ts` | Saltwater spot pages: one `catalog_entries` row, `meta.wire`, and stored `meta.salinityClass`. GIS and shore ids open only when `salinityClass` is `saltwater`. Empty catalog or a missing database throws `CatalogUnavailableError`. No GIS or file fallback. |
| `src/lib/catalog/load-saltwater-spots.server.ts` | Saltwater board and `/api/fishing/saltwater-places`: catalog `saltwater_spot` rows with `meta.wire` and `salinityClass: saltwater`. Empty wire throws `CatalogUnavailableError`. No GIS fallback. |
| `src/lib/catalog/load-freshwater-spots.server.ts` | Freshwater board, GIS href enrich, and fishing-map identity pins: catalog `freshwater_spot` rows with `meta.wire`. Live USGS flow is overlaid at read time. Empty wire throws `CatalogUnavailableError`. No GIS or file fallback. Search chunks omit `meta.wire` so each freshwater shard stays under the 2 MB cache limit. Catalog load rewrites leftover `/fishing/freshwater?…` hrefs to the fishing map. |
| `src/lib/fishing/tide-station-catalog.server.ts` | NOAA CO-OPS tide stations: `catalog_entries` kind `tide_station` with ids `tide_station:coops-*`. Tide station pages, the Conditions Tides tab, nearest-tide links, and saltwater board tide links read this cached list. NOAA predictions stay live. Empty rows or a missing database throw `CatalogUnavailableError`. No JSON fallback. |

## Community stays on its own tables

Posts, photos, pins, routes, and members are crew content. They already have shared loaders. Do not copy them into `catalog_entries` or the other catalog tables.

| Loader | What it reads |
| --- | --- |
| `src/lib/community-lists.ts` `listCommunityPins` / `listCommunityRoutes` | Public pin and route lists. Cached under `MAP_TAG`. Search, `/pins`, `/routes`, and the community feed use these. |
| `src/lib/public-reads.ts` `listMembersCached` | Approved members (`role` is `member` or `admin`). Same list for every visitor. `/members`, `/community?tab=members`, and Cmd+K member hits use this cache. |
| `src/lib/public-reads.ts` `listGalleryCached` / `listPhotoMembersCached` | Public photo gallery pages and the photo-member filter. |
| `src/lib/public-reads.ts` `listPhotosForCommandSearchCached` | Public photo titles for Cmd+K. Same rows for every visitor. Photo writes call `bumpMapCache()`. |
| `src/lib/public-reads.ts` `listPostsCached` | Member posts. The posts list and signed-in search use this cache. |
| `src/lib/community/feed-stream.ts` | Community feed slice of posts, photos, pins, and routes. |
| `src/lib/posts.ts` `loadMapData` | Community map points and lines. A viewer who owns a `hide_ends` route gets an uncached private read. |

Cmd+K photo and member slices are safe to cache because those reads do not depend on who is looking, and they do not include posts. `/api/search` still builds the public index first, then merges posts only when a viewer is signed in. Signed-in responses stay `Cache-Control: private`. Caching the merged signed-in index, or serving that merge to a signed-out visitor, would leak member posts.

## Still reads git files at runtime

These modules import repo JSON (or TypeScript generated from it) and still run on some requests, or they sit on a module that runtime pages also import.

| Path | Runtime use |
| --- | --- |
| `src/lib/places-directory.ts` `buildHomePlaceSelectorRows()` | File-built picker list. Runtime home and `/places/[slug]` picker read `catalog_poi` first; this file list is the order template and the fallback when Postgres is unavailable. Tests lock that order and fallback. |
| `src/lib/mountains.ts` | Runtime mountain loaders read the places blob and `catalog_peak_pairs`. The module still re-exports `buildMountainsFromFiles` and file-based `challengePeakHref` because tests import those names from here. Page and map code call `challengePeakHrefFromCatalog` or `pairedPlaceId`. |
| `src/lib/maps/map-hub-weather-index.ts` | Runtime hub search uses `stationDirectory`, `stationLocation`, and `webcamCatalog`. The same module still holds `loadWeatherHubSearchItemsFromFiles` for tests. |
| `src/lib/fishing/coops-tide-catalog.ts` | `src/lib/fishing/fixtures/coops-ne-tide-catalog.json` for import, tests, fishing-map stations, search tide subtitles, popup enrich, and shore-spot helpers. Tide station pages, the Tides tab, and nearest-tide links read catalog rows. |
| `src/lib/maps/generated/water-stations-geojson.ts` | Fishing gauge and saltwater page-preview pins, plus fishing-map tide/harbor station pins. Gauge pages and saltwater spot pages were left on this snapshot so the preview pins stay the same. |

`src/lib/mountain-weather/places-from-files.ts` and `src/lib/maps/generated/peaks-geojson.ts` stay for import, tests, and `npm run maps:peaks`. Page and map runtime paths no longer import them.

## Import, tests, and offline tools only

| Path | Role |
| --- | --- |
| `src/lib/catalog/import/*`, `scripts/catalog/*` | One-time seed from legacy files + live GIS/board fetches; deploy sync scripts |
| `src/lib/catalog/import/challenges-from-files.ts` | Challenge JSON. Import and tests use it. Runtime challenge pages read the `challenge_lists` blob. |
| `config/challenges/*`, `config/mountains/list-pairs.json` | Import seed, file-based `challengePeakHref` for tests, and the offline command-search test helper |
| `src/lib/mountain-weather/places-from-files.ts` | Bundled `places.json` for import, tests, and scripts |
| `src/lib/maps/generated/peaks-geojson.ts` | Git snapshot from `npm run maps:peaks`. Tests read feature counts. Page previews read the places blob. |
| `src/lib/command-search-static.ts` | Offline command-search test helper. Runtime Cmd+K uses catalog rows and `command-search-hub.ts`. |
| `src/lib/mountains/challenge-peak-href.ts` | File pairing for tests. Runtime peak links read `catalog_peak_pairs`. |
| `config/mountain-weather/station-locations*.json` | Import, deploy sync into `catalog_station_locations`, and offline matching tests |
| `src/lib/mountain-weather/station-directory-build.ts` | Builds the directory at import and deploy sync |
| `src/lib/maps/map-hub-weather-index.ts` `loadWeatherHubSearchItemsFromFiles` | File copy for tests. Runtime hub search uses `stationDirectory`, `stationLocation`, and `webcamCatalog`. |
| `src/lib/mountain-weather/place-stations-from-files.ts` | Offline matching tests. Live tab matching uses `place-stations.ts` (Postgres directory and locations). |
| `src/lib/mountain-weather/webcams-from-files.ts` | Import, deploy sync, offline URL checks, and config tests. Runtime availability and camera pins read `catalog_webcams`. |

## Still read at runtime but not catalog listings

Live feed wiring, map geometry, and UI helpers:

| Path | Why it remains |
| --- | --- |
| `src/lib/mountain-weather/stations.ts`, `snow-depth-stations.ts`, parsers | File readers for import, deploy sync, and tests. Live feed parsers still describe **how** to call NWS, coop, Compass, and the other sources. The live Stations fetch list reads `catalog_station_feeds`. |
| `src/lib/mountain-weather/*-bindings*.json` (and bindings in code) | NWS grid/point keys, avalanche zones, sun paths for **live** forecast fetches on `/places/[slug]` |
| `config/mountain-weather/main-places.json` | Home dashboard **picker** ids (`MAIN_PLACE_IDS`), not the catalog index |
| `src/lib/maps/map-catalog-peaks.ts` | Hybrid map peak labels from the `mountain_weather_places` blob via `/api/catalog/peak-labels` |
| Generated geojson / PMTiles (incl. R2 fishing & backcountry tiles) | Map shapes; not catalog rows |
| `src/lib/fishing/*-waters.ts`, lakes, stocking, PFR parking | Import and `catalog:refresh-fishing-catalog` still fetch live GIS and board services. Runtime board lists read catalog wire. Map shapes stay PMTiles or viewport GIS. NY angler parking on the fishing map stays a live PFR read. |
| Peak Finder `public/peak-finder/*` | Separate static product; not the site catalog |

Live readings (NWS, USGS, NOAA) are never stored as catalog truth.

## Database connections

`getDb()` prefers **`DATABASE_URL_UNPOOLED`**, then `DATABASE_URL`. That matches Vercel CI (migrations job often sets only unpooled) and avoids pooler issues during one-shot `catalog:import`. For normal app traffic on Vercel, either URL works; unpooled is slightly better for long imports; pooled is fine for request-scoped queries. **No production connection change is required** beyond ensuring both env vars stay set as today.

## Production (not done by agents)

1. Run `drizzle/0037_catalog_core.sql` and `drizzle/0038_catalog_blobs.sql` on Neon `main` (repair: migration 0036 was journaled but `catalog_items` was never created).
2. `npm run catalog:import` once with production `DATABASE_URL` (use `ALLOW_CATALOG_REIMPORT=1` only on empty catalog).
3. Deploy app that requires populated catalog + blobs (pages throw `CatalogUnavailableError` if missing).

Order: **SQL migrations → import → deploy**. Never run `npm run db:migrate` against live `main` per Jake; apply SQL by hand and journal.
