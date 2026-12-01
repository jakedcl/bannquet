# Freshwater fishing dashboards

Per-state tables on `/fishing/freshwater` use the shared `FishingWaterRow` model in `src/lib/fishing/fishing-waters.ts`. Map GIS loaders feed dashboard builders in `*-waters.ts` files; `assembleFreshwaterRows` in `freshwater-rows.ts` merges them with USGS gauges and honest link-only fallbacks.

## Rules

- Use only fields the state’s own loaders already expose (map GIS, Open Data, USGS gauges, PDF stocking, etc.).
- Every data row needs WGS84 `lat`/`lon` and a stable `id` (map popup targets later).
- Label the **Source** column with the official dataset name and link.
- Where a state has no trustworthy table (stale GIS, HTML-only stocking), keep a **Link only** row — never invent acres, counts, or dates.

## Vermont (PR #1)

Loader: `src/lib/fishing/vt-waters.ts` — statewide bbox, `loadVtFishing` at z10, 24h cache.

| Map source | Dashboard types |
|---|---|
| VT ANR tourism GIS layer 163 | Fishing access (species flags, ramp, access type, town, county) |
| Atlas special-reg streams/lakes (31, 32) | Special regulations; regs text when `SectionDescription` is present; feature URL when published |
| Atlas restricted streams/lakes (46, 47) | Restricted stream / Restricted lake |
| Atlas wild brook waters (49) | Wild trout |
| Atlas streambank parcels (21) | Streambank fishing |
| Atlas family-friendly sites (53) | Family-friendly fishing |
| Atlas F&W facilities (51) | Fish & wildlife facility (location only; noted in Comments) |

**Not surfaced (why):** 2021 stocking (stale GIS); duplicate access layer 2; atlas parking layer 3; Chittenden-only layer 54; lake acres/depth (no layer); USGS extra flow dots (map-only); stocking tab = HTML schedule link only.

## Massachusetts (MA)

**Sources (same as the fishing map `ma` loader):**

| Layer | Dashboard types | Fields surfaced |
|---|---|---|
| MassWildlife CFR | Trout stream | Stream name, town (when on feature), coldwater status line, map-midpoint lat/lon, `maf-trout_stream-*` id |
| OFBA access sites | Fishing access, boat launch, fishing pier | Site name, town, facility type, ramp type, fee/restricted/coastal in description, pond-map or MassGIS link |
| Trout stocking joined view | Stocked water, planned stocking | Waterbody, town, season, stocked date or planned label, stocking detail line |

**Caches:** `loadMaDashboardRows` revalidates every 6 hours (matches the map API stocking TTL).

**Link only:** statewide fishing regulations; separate lake/pond acreage and depth tables; trout stocking stats table counts.

## Pennsylvania (PA)

See `src/lib/fishing/pa-waters-pfbc.ts` — PFBC PASDA + AGOL access layers at statewide scope; same fields as the map loader where applicable.

## Next states

Follow the same pattern: `*-waters.ts` + `build*WaterRows` + wire `FreshwaterSources` on `freshwater/page.tsx`.