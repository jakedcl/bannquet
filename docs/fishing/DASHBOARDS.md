# Freshwater fishing dashboards

Per-state tables on `/fishing/freshwater` use the shared `FishingWaterRow` model in `src/lib/fishing/fishing-waters.ts`. Map GIS loaders feed dashboard builders in `*-waters.ts` files; `assembleFreshwaterRows` in `freshwater-rows.ts` merges them with USGS gauges and honest link-only fallbacks.

## Massachusetts (MA)

**Sources (same as the fishing map `ma` loader):**

| Layer | Dashboard types | Fields surfaced |
|---|---|---|
| MassWildlife CFR | Trout stream | Stream name, town (when on feature), coldwater status line, map-midpoint lat/lon, `maf-trout_stream-*` id |
| OFBA access sites | Fishing access, boat launch, fishing pier | Site name, town, facility type, ramp type, fee/restricted/coastal in description, pond-map or MassGIS link |
| Trout stocking joined view | Stocked water, planned stocking | Waterbody, town, season, stocked date or planned label, stocking detail line |

**Caches:** `loadMaDashboardRows` revalidates every 6 hours (matches the map API stocking TTL).

**Link only (unchanged when GIS loads):**

- Statewide fishing regulations (no per-water reg text on the MassWildlife GIS layers we load).
- Separate lake/pond acreage and depth tables (not on the map layers).
- Trout stocking stats table (counts per activity) — the map join exposes `join_count` in the loader only, not species per drop.

**Not on the map (intentionally skipped per FISHING-FINISH-PLAN Appendix D):**

- GoFish MA access, CZM coastal ramp layers, pond bathymetry points, DWSP/Quabbin fishing areas, hatcheries, fish consumption advisories.
- OFBA `FISH_CODES` (numeric codes without a published key — omitted from popups and the table).