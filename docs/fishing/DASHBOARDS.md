# Fishing dashboards

Shared row model: `FishingWaterRow` in `src/lib/fishing/fishing-waters.ts`.

## Hub (`/fishing`)

`/fishing` redirects to `/fishing/freshwater`. `/fishing/freshwater` and `/fishing/saltwater` redirect into Conditions → Places. Gauge pages stay at `/fishing/[site]`. Saltwater spots stay at `/fishing/saltwater/place/[id]`. GIS freshwater search hits open `/map` with the fishing preset and `selected=` set to the catalog id.

## Freshwater (`/fishing/freshwater`)

The retired board index redirects to Places. Per-state GIS and board rows still live in `*-waters.ts` files for import and `catalog:refresh-fishing-catalog`; `assembleFreshwaterRows` in `freshwater-rows.ts` merges them with USGS gauges and honest link-only fallbacks. Runtime lists read catalog `meta.wire`.

`GET /api/fishing/freshwater-board` still builds **per-state cached slices in parallel**, returns **summary wire rows** (table columns only), and **paginates** (default 400 rows; server-side `q` and `kind` filters). Partial source failures surface in `problems` while other rows still render. The unused board UI (`FreshwaterBoardLoader` and the retired browse shells) is gone.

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

State-specific `*-waters*.ts` loaders; see each state's test file. Import still assembles those rows in `scripts/catalog/freshwater-import.ts`.

## Saltwater (`/fishing/saltwater`)

Table-first. See `docs/fishing-data-provenance.md` ("Saltwater revamp") for labels and the 15-mile cutoff.

- **Fishing spots** — `/api/fishing/saltwater-places` still serves the catalog wire rows (NJ/CT/RI/ME/MA coastal access, piers and launches, plus the 13 Staten Island shore spots). Spot pages stay at `/fishing/saltwater/place/[id]`. The unused `SaltwaterBoard` landing is gone.
- **Spot pages** (`/fishing/saltwater/place/[id]`; legacy `/fishing/saltwater/[slug]` redirects) — one component. Predicted tides, Measured water temp and wind (named sensor, miles), Forecast NWS marine, Curated NY regs, and Curated NYS DOH eat-safe only when the spot has a DOH `waterId`. Other states link to official regulations and consumption pages.
- **Tide station pages** (`/fishing/saltwater/station/[id-or-slug]`) — "Tide station: {name}", says whether the station is a prediction point, live sensors, or a live gauge (from NOAA's instrument lists).
- **All tide stations** — collapsed table of all 702 stations at the bottom of the landing, so none is hidden.
- Old `?station=` links redirect to the station page.
Honest **Link only** in Source for layers without live readings on the board (ocean areas, reefs, consumption advisories).