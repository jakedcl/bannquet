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
- Fishing may show a value Bannquet works out (flow trend, flow vs median, tide curve, sun, moon and solunar times), always labelled **Calculated** or **Estimated** with its method; labels are in `docs/fishing-data-provenance.md`. Weather pages never do this (`HANDOFF.md`).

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

Table-first. See `docs/fishing-data-provenance.md` ("Saltwater revamp") for labels and the 15-mile cutoff.

- **Fishing spots** — client-loaded JSON from `/api/fishing/saltwater-places`. Places you fish from: NJ/CT/RI/ME/MA coastal access, piers and launches, plus the 13 Staten Island shore spots. Filters: state, type, Staten Island area. Columns show the nearest tide station and nearest temp/wind sensor with miles, or a dash past 15 miles. No live values on the landing.
- **Spot pages** (`/fishing/saltwater/place/[id]`; legacy `/fishing/saltwater/[slug]` redirects) — one component. Predicted tides, Measured water temp and wind (named sensor, miles), Forecast NWS marine, Curated NY regs, and Curated NYS DOH eat-safe only when the spot has a DOH `waterId`. Other states link to official regulations and consumption pages.
- **Tide station pages** (`/fishing/saltwater/station/[id-or-slug]`) — "Tide station: {name}", says whether the station is a prediction point, live sensors, or a live gauge (from NOAA's instrument lists).
- **All tide stations** — collapsed table of all 702 stations at the bottom of the landing, so none is hidden.
- Old `?station=` links redirect to the station page.
Honest **Link only** in Source for layers without live readings on the board (ocean areas, reefs, consumption advisories).