# Fishing PMTiles (map merge phase 4)

Weekly offline build of Northeast fishing official GIS as PMTiles plus legend counts JSON, same pattern as [backcountry-tiles.md](./backcountry-tiles.md).

## Build locally

```bash
npm run tiles:fishing
```

Needs network, `tippecanoe` on PATH (`apt install tippecanoe`). Output: `dist/fishing-tiles/fishing.pmtiles`, `fishing-counts.json`, and `source-cache/` (per-upstream snapshots saved in the workflow artifact).

Tile scripts load NY PFR parking through `loadParkingAreasForTiles()` (direct `fetchParking`, no Next.js Data Cache). Upstream GIS fetches retry with backoff; if a host still fails, that source’s last good `source-cache` layer is reused so the weekly run can finish and publish. Skipped sources are logged in the build output.

## Preview copy (optional)

- `FISHING_TILE_PREVIEW_COPY=1` — copy outputs to `public/fishing-tiles-preview/` when the PMTiles file is ≤ 4 MB (gitignored)

## Runtime

Set `NEXT_PUBLIC_FISHING_PMTILES_URL` (or `NEXT_PUBLIC_FISHING_TILES_BASE_URL`) to the public directory that serves `fishing.pmtiles` and `fishing-counts.json`, e.g. `https://tiles.bannquet.com/fishing/v1`.

When unset, the fishing map keeps using `/api/fishing/viewport` for official GIS (except tide/harbor stations; those always use `config/maps/water-stations.geojson`). River, lake, stocking places, crew put-ins, and parking still load as before.

When set, official GIS polygons/lines/points and merged NY **parking** (`dec_parking`) come from `fishing.pmtiles` — not `NEXT_PUBLIC_BACKCOUNTRY_PMTILES_URL`. Backcountry parking PMTiles still feed `/map/backcountry` only.

## First-time publish (blocked until ops)

Preview still loads live GIS when the env var is missing and [https://tiles.bannquet.com/fishing/v1/fishing.pmtiles](https://tiles.bannquet.com/fishing/v1/fishing.pmtiles) returns 404. To enable tiles:

1. Run `npm run tiles:fishing` (or wait for `.github/workflows/fishing-tiles.yml`) with R2 secrets: same as backcountry upload plus optional `R2_FISHING_PREFIX` (default `fishing/v1/`).
2. Set **`NEXT_PUBLIC_FISHING_PMTILES_URL`** on Vercel to the public directory URL (e.g. `https://tiles.bannquet.com/fishing/v1`) so both `fishing.pmtiles` and `fishing-counts.json` resolve.

## CI

`.github/workflows/fishing-tiles.yml` runs weekly (and on demand). R2 upload is optional via the same secrets as backcountry tiles plus `R2_FISHING_PREFIX` (default `fishing/v1/`).