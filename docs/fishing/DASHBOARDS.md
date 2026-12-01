# Fishing dashboards

Shared row model: `FishingWaterRow` in `src/lib/fishing/fishing-waters.ts`.

## Hub (`/fishing`)

The section home summarizes cached loaders already used on the sub-pages (`loadTides`, `loadWater`, `loadWind`, `loadMountainGauges`, `loadDailyMedians`, `loadActualStocking`, `skyFor`). It offers entry rows to saltwater, freshwater, and the fishing map; freshwater state chips; saltwater conditions at the default tide station; solunar periods (labeled for fun); river-flow and in-season teasers; NY stocking headlines (`src/lib/fishing/fishing-hub.ts`); rules links with last-checked dates; and a short shore-spot list.

## Freshwater (`/fishing/freshwater`)

Per-state tables use map GIS loaders in `*-waters.ts` files; `assembleFreshwaterRows` in `freshwater-rows.ts` merges them with USGS gauges and honest link-only fallbacks.

The merged **All states / All types** list can serialize to many megabytes. Rows load from `GET /api/fishing/freshwater-board` (`FreshwaterBoardLoader` on the page), not the React Server Components Flight stream. That API builds **per-state cached slices in parallel**, returns **summary wire rows** (table columns only), and **paginates** (default 400 rows; server-side `q` and `kind` filters). Partial source failures surface in `problems` while other rows still render.

### Rules

- Use only fields the state's own loaders already expose (map GIS, Open Data, USGS gauges, PDF stocking, etc.).
- Every data row needs WGS84 `lat`/`lon` and a stable `id`.
- Label the **Source** column with the official dataset name and link.
- Where a state has no trustworthy table (stale GIS, HTML-only stocking), keep a **Link only** row — never invent acres, counts, or dates.

### Vermont (PR #1)

Loader: `src/lib/fishing/vt-waters.ts` — statewide bbox, `loadVtFishing` at z10, 24h cache.

| Map source | Dashboard types |
|---|---|
| VT ANR tourism GIS layer 163 | Fishing access (species flags, ramp, access type, town, county) |
| Atlas special-reg streams/lakes (31, 32) | Special regulations; regs text when `SectionDescription` is present |
| Atlas restricted streams/lakes (46, 47) | Restricted stream / Restricted lake |
| Atlas wild brook waters (49) | Wild trout |
| Atlas streambank parcels (21) | Streambank fishing |
| Atlas family-friendly sites (53) | Family-friendly fishing |
| Atlas F&W facilities (51) | Fish & wildlife facility |

**Not surfaced (why):** 2021 stocking (stale GIS); duplicate access layer 2; stocking tab = HTML schedule link only.

### Massachusetts (MA)

Same sources as the fishing map `ma` loader (CFR trout streams, OFBA access, trout stocking joined view). `loadMaDashboardRows` revalidates every 6 hours.

### Pennsylvania (PA)

`src/lib/fishing/pa-waters-pfbc.ts` — PFBC PASDA + AGOL access at statewide scope.

### Connecticut, Rhode Island, Maine, New Hampshire, New Jersey

State-specific `*-waters*.ts` loaders; see each state's test file and `freshwater/page.tsx` wiring.

## Saltwater (`/fishing/saltwater`)

- **Conditions** — five NY Bight CO-OPS stations (`tide-stations.ts`); Great Kills default; no combined "All tides" view.
- **Coastal places** — same GIS sources as the Fishing map's saltwater legend (NJ/CT/RI/ME/MA coastal access, advisories, ocean areas, reefs, NOAA tide catalog, coastal boat launches and piers, plus curated Staten Island shore spots). Loaded at state zoom 12 via `saltwater-waters-gis.ts`.
- **Tide column** — nearest CO-OPS station; links to this board when one of the five picker stations, otherwise NOAA (no invented predictions).

Honest **Link only** in Source for layers without live readings on the board (ocean areas, reefs, consumption advisories).