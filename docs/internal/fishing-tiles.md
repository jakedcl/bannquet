# Fishing PMTiles (map merge phase 4)

Weekly offline build of Northeast fishing official GIS as PMTiles plus legend counts JSON, same pattern as [backcountry-tiles.md](./backcountry-tiles.md).

## Build locally

```bash
npm run tiles:fishing
```

Needs network, `tippecanoe` on PATH (`apt install tippecanoe`). Output: `dist/fishing-tiles/fishing.pmtiles` and `fishing-counts.json`.

## Preview copy (optional)

- `FISHING_TILE_PREVIEW_COPY=1` — copy outputs to `public/fishing-tiles-preview/` when the PMTiles file is ≤ 4 MB (gitignored)

## Runtime

Set `NEXT_PUBLIC_FISHING_PMTILES_URL` (or `NEXT_PUBLIC_FISHING_TILES_BASE_URL`) to the public directory that serves `fishing.pmtiles` and `fishing-counts.json`, e.g. `https://tiles.bannquet.com/fishing/v1`.

When unset, the fishing map keeps using `/api/fishing/viewport`. River, lake, stocking places, crew put-ins, and parking still load as before.

Unified **parking** on both backcountry and fishing maps uses **backcountry** PMTiles (`NEXT_PUBLIC_BACKCOUNTRY_PMTILES_URL`), which includes merged NY angler parking in the weekly backcountry build.

## CI

`.github/workflows/fishing-tiles.yml` runs weekly (and on demand). R2 upload is optional via the same secrets as backcountry tiles plus `R2_FISHING_PREFIX` (default `fishing/v1/`).