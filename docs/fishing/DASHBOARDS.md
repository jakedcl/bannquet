# Freshwater fishing dashboards (per-state rollout)

Foundation: PR #133 (`fishing-waters.ts`, `freshwater-rows.ts`, `/fishing/freshwater`).

## Rules

- Use only fields the state’s own loaders already expose (map GIS, Open Data, USGS gauges, PDF stocking, etc.).
- Every data row needs WGS84 `lat`/`lon` and a stable `id` (map popup targets later).
- Label the **Source** column with the official dataset name and link.
- Where a state has no trustworthy table (stale GIS, HTML-only stocking), keep a **Link only** row — never invent acres, counts, or dates.
- Do not change map-layer code in dashboard PRs unless fixing a shared attribute the table needs (optional GIS properties are OK).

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

**Not surfaced (why):**

- **2021 stocking locations (atlas layer 52)** — stale; skipped on the map and here. Stocking tab links to the official HTML schedule only.
- **Duplicate atlas tourism access (layer 2)** — not loaded on the map (deduped with layer 163).
- **Atlas parking (layer 3)** — not on the map; would need dedupe against access before a row is honest.
- **Chittenden County fishing (54)** — county-only; skipped on the map.
- **Lake acres / bathymetry / depth** — no free official VT layer in the fishing loaders; not invented.
- **USGS extra flow dots (`usgs-extra`)** — map-only viewport fetch, not the curated mountain gauge list; not mixed into the VT rivers table.
- **Curated USGS mountain gauge** — Greens site `04288000` appears when USGS reports Vermont; no other VT-only gauge is in `gauges.ts` yet.

## Next states

Follow the same pattern: `*-waters.ts` + `build*WaterRows` + wire `FreshwaterSources` on `freshwater/page.tsx`.