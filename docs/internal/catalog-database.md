# Catalog database

The public catalog (search, `/places`, Mountains index, map `?selected=`, nearest-station links) is stored in Postgres. Legacy JSON and TypeScript lists were copied in **once** with `npm run catalog:import`. After that, **edit the database** — the import does not run again on an already-seeded database, so hand-kept files cannot overwrite catalog rows on deploy or CI.

## Tables

| Table | Holds |
| --- | --- |
| `catalog_places` | One row per real place or point (name, coordinates, state, region, land/water). |
| `catalog_entries` | Search/map surfaces with stable ids (`mountain:marcy`, `weather_station:KMWN`), href, tags, search text. Linked to a place when there is one. |
| `catalog_poi` | The 170 curated **Points of Interest** on `/places`. |
| `catalog_mountain_peaks` | Challenge-list peaks tied to each mountain (bagging + list filters). |

## One-time import

```
npm run db:migrate -- --yes    # preview / new branch only — not production main without Jake
npm run catalog:import         # fails if catalog_entries is already populated
```

`ALLOW_CATALOG_REIMPORT=1` clears and re-imports on a **throwaway** database only (local reset). Do not use on production or shared preview after go-live.

## Changing the catalog after go-live

Use SQL or an admin tool against `catalog_places`, `catalog_entries`, `catalog_poi`, and `catalog_mountain_peaks`. Examples:

- Rename a POI label: update `catalog_places.name` and/or `catalog_poi.display_name`, and `catalog_entries.name` for the relevant entry ids.
- Add a menu page to search: insert a `catalog_entries` row (`kind = menu_page`, `place_id` null).
- Adjust `/places` membership: insert/update/delete `catalog_poi` and the linked `catalog_places` row.

No redeploy is required for pure catalog text/href changes; cache tags `catalog` / `site-search` revalidate within an hour, or bump via deploy.

## What still lives in files (not the catalog)

These are **operational** configs — how to fetch live or forecast data — not a second copy of the catalog:

| Source | Why it remains |
| --- | --- |
| `config/mountain-weather/places.json` (+ bindings in code) | NWS office, grid/point forecast keys, avalanche zones for `/places/[slug]` **live forecast** pages. |
| `src/lib/mountain-weather/stations.ts` + `station-directory.ts` | Per-station **feed identity** (NWS id, coop network, Compass road id, resort slug) for station pages and parsers — not the public search listing. |
| `config/mountain-weather/station-locations*.json` | Vetted coordinates for station pins (generated + hand fixes). |
| `config/challenges/*` | Peak-list definitions used for challenge UX until fully mirrored in `catalog_mountain_peaks` edits. |
| Generated geojson / PMTiles (incl. R2 fishing & backcountry tiles) | Map shapes and pins; not catalog rows. |

Live readings (NWS, USGS, NOAA) are never stored as catalog truth.

## Production (not done by agents)

1. Run `drizzle/0037_catalog_core.sql` on `main` (repair: migration 0036 was journaled but `catalog_items` was never created).
2. `npm run catalog:import` once with production `DATABASE_URL`.
3. Deploy app that reads catalog only from Postgres.