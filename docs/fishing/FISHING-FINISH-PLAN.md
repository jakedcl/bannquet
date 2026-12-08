> **Status (2026-12-07): built.** Phases 1 to 8 shipped: the source registry and shared popup and legend, all nine state loaders (NY, VT, NH, MA, PA, CT, NJ, RI, ME), NOAA tide stations, extra USGS flow dots at zoom 10 and up, and the Phase 8 QA pass (`QA-REPORT.md`). Jake's decisions below were applied. What is left is looking at the map by eye on production (coastal tide dots, mobile legend, popups). Weather, Land and Slope stay out of scope. The rest of this file is the original plan and research, kept for reference.

> **Update:** Phase 1 merged as `c73b812`. Branch from current `main`.

# JAKE'S DECISIONS (Nov 30, 2026, 9:55 PM ET) — these override section 8 defaults

Jake is not a fisherman. His goal: as much free, reliable data as possible on the map; he will cut back later. Judgement calls below were made for him.

1. Pennsylvania: YES. 2. PA natural-reproduction streams: YES (zoom 11+).
3. PA/CT "Best/Enhanced Fishing" lists: include only if they come from the same official GIS/API as the rest and add no new code path; skip otherwise.
4. NJ: YES, include. Before building PA, MA, CT, RI, NJ, ME, run a short "completeness sweep" per state (Phase 0): confirm no free official layer is missing (hatcheries, access, stocking, regs, species lists, ice/water temp, fish consumption advisories, boat launches). Record found/not-found in Appendix D. If a sweep finds nothing new, build with what the plan lists.
5. NJ ocean prime fishing areas and the 20 reef polygons: YES.
6. NOAA tides: YES. Thinned small dots on the coast only; tap shows the station name, next high/low tide, and water temp where the station has it. Prefer the 41 Northeast water-temp stations; thin the rest.
7. USGS gauges: YES, add quieter extra flow dots at z10+ beyond the 52 curated pins (curated pins stay prominent).
8. Regulations: link out to the official regs page; show a short line only when it is significant (e.g. special-regulation / catch-and-release-only water). Always say "check current regs."
9. NH Freshwater Fishing Guide polygons: YES as a quiet fill, labeled classes only (coldwater / warmwater / mixed); skip the 596 unlabeled.
10. VT family-friendly (25) and 15 facilities: YES.
11. MA stocking: PRIORITY IS HONESTY AND RELIABILITY. Planned drops must look clearly different from actual stocked-on-date records (different color/label: "Planned" vs "Stocked <date>"); never show planned as already in the water. Apply the same rule to every state: every point must show source, and date if it has one. No unlabeled data.
12. CT management areas: all types available.

General rule from Jake: if data is unclear or unreliable, leave it off rather than show it unlabeled.

---

> **Update (Nov 30, 2026, 7:40 PM ET):** PRs #111 and #112 are now merged to `main` as one squash commit `f597beec59c32b5d27c8275d7e9c2b21c22e97b5` and live on bannquet.com. Branch from current `main`, not `b468203`.

# Finish the Bannquet Fishing basemap layer

**Status:** research and planning only. Nothing in this document was built, pushed, or merged.  
**Verified:** 30 Nov 2026, America/New_York (box-local). Every REST URL listed as "verified" was fetched live with a no-key request and `User-Agent: Bannquet (admin@bannquet.com)`. Endpoints that failed or were not found are marked honestly.  
**Audience:** a coding agent with zero prior context. Follow the standing rules in §10. Preview PRs only. Do not merge unless Jake explicitly says "merge". Keep the work at $0, no API keys, no toggles.

---

## 1. Goal and current state

### Goal

Finish the **Fishing** basemap pill on Jake's Bannquet map (`jakedcl/bannquet`, Next.js + MapLibre) so it covers the Northeast with official, no-key public fishing GIS: access (launches, piers, parking, shore access), trout waters, special-regulation waters, stocking, and a light saltwater/coastal set. Everything stays **inside the existing Fishing basemap layer**. No new toggles or checkboxes. Build as reusable map-layer modules, in the same style as the current `fishing` / `backcountry` modules. Retro UI, plain language, do not sacrifice accuracy when simplifying shapes.

### What is already built (treat this as the baseline)

As of this research, **PR #112 was squash-merged into PR #111** on 30 Nov 2026 at 7:33 PM ET. Combined head:

- Branch: `lurk/map-fishing-ny-dec`
- SHA: `b468203f61a8a55fdff5f2f368d676669665541f`
- PR #111 was still **open** against `main` (`42ef8af848e9a350c57a8e857a7bd07d2a787fa2`, "Weather: split Conditions into Extremes and Stations (#109)"). It may have landed since. **Fetch `origin/main` first.** If #111 is merged, start from `main`. If not, branch from `b468203`.

Already on that combined branch:

| Area | What the Fishing pill already shows |
|---|---|
| Conditions / places | Curated USGS river-flow gauges (52 sites across Catskills, Adirondacks, Greens, Whites, Maine, NJ, PA, CT, MA), lake pins, NY planned-stocking pins (Open Data `d9y2-n436`), Maine stocking parsed from the official PDF (board pages, not the GIS layer), PFR parking from NY Open Data `9vef-6whi`, lake/coastal depth rasters |
| NY DEC GIS | Trout streams, special-regulation reaches, public fishing rights polygons, DEC parking (deduped 45 m with Open Data parking, DEC wins), fishing piers (32 statewide — sparse is a data limit), boat launches |
| Vermont | Access sites, special-regulation streams and lakes, restricted streams and lakes, wild brook trout waters, streambank fishing parcels. 2021 stocking **skipped on purpose** |
| New Hampshire | NHFG + GRANIT access (45 m dedupe, FG wins), stocked streams, stocked lakes, kids' ponds. No official special-reg or PFR layer |

Plumbing already in place:

- `GET /api/fishing/[source]?bbox=&zoom=` with sources `ny-dec`, `vt`, `nh`
- Per-state bbox gating, 24h `unstable_cache` keyed by zoom bucket, zoom-scaled `maxAllowableOffset` / `geometryPrecision`
- Feature caps: 800 for PFR, 2000 otherwise (VT atlas layers omit `resultRecordCount` because the server rejects it)
- Client fetches all in-view sources on map move (350 ms debounce), merges, applies per-kind GeoJSON sources
- 45 m point dedupe (access / launch / parking), official/state source wins
- Legend, popups, basemap note, attribution

### What "finish" means

1. Refactor to a **source registry** so adding a state is one config entry + one loader + tests, not a route rewrite.
2. Close leftovers in NY / VT / NH (popup fields, NH same-name duplicates, NH lake guide, NY regulation/stocking attributes already on the DEC layer).
3. Add **MA, PA, NJ, CT, RI, ME** from the verified no-key sources below.
4. Add cheap cross-cutting layers (NOAA tide stations on the coast; optional USGS coverage expansion) if Jake agrees.
5. Group the legend, share one popup builder, set zoom/caps so a viewport stays fast, degrade gracefully when a state host is down, and ship unit fixtures + a live smoke script.

---

## 2. Architecture and design (match the real files)

### 2.1 Files that already exist (do not invent new paths unless this plan says to add them)

| Path | Role |
|---|---|
| `src/lib/maps/layers/fishing.ts` | MapLibre hook: layers, viewport fetch, popups, parking merge |
| `src/lib/maps/layers/fishing-meta.ts` | Legend entries, kind paint, min-zooms, layer/source id helpers |
| `src/lib/maps/layers/FishingLegend.tsx` | Collapsible legend (mobile `<details>`) |
| `src/lib/maps/layers/fishing.test.ts` | Layer-module tests |
| `src/components/map/FishingBasemapNote.tsx` | On-map source credit |
| `src/app/api/fishing/[source]/route.ts` | Cached GIS API. `FISHING_GIS_SOURCES` + per-source loader map |
| `src/lib/fishing/fishing-gis-types.ts` | `FISHING_GIS_SOURCES`, `FISHING_GIS_KINDS`, `FishingGisProperties`, attribution, test bboxes |
| `src/lib/fishing/fishing-gis-client.ts` | `mergeFishingGisLoads`, `dedupeFishingPointFeatures` (45 m) |
| `src/lib/fishing/fishing-load-result.ts` | `emptyFishingGisLoad`, `pushFishingGisFeature` |
| `src/lib/fishing/fishing-source-routing.ts` | `fishingSourcesForBbox` via `bboxTouchesState` |
| `src/lib/fishing/fishing-parking-dedupe.ts` | DEC vs NY Open Data parking, 45 m, DEC wins, copy Open Data attrs onto DEC dots |
| `src/lib/fishing/ny-dec-fishing.ts`, `ny-dec-types.ts` | NY loader |
| `src/lib/fishing/vt-fishing.ts` | VT loader |
| `src/lib/fishing/nh-fishing.ts` | NH loader, including `dedupeNhAccess` (FG vs GRANIT, 45 m only) |
| `src/lib/backcountry/arcgis-geojson.ts` | Shared `queryArcgisGeoJson`, `nameFromFields`, `propByFieldName`, `omitResultRecordCount` |
| `src/lib/backcountry/arcgis-query.ts` | `backcountryZoomBucket` (6/8/10/12/14), `halfPixelDegrees`, `geometryPrecisionForZoom` |
| `src/lib/backcountry/state-bbox.ts` | `STATE_VIEW_BOUNDS` today: **NY, NH, VT, MA only** |
| `src/lib/backcountry/parse-bbox.ts` | `w,s,e,n` parser |
| `src/lib/fishing/gauges.ts` | 52 curated USGS sites |
| `src/lib/fishing/stocking.ts` | NY Open Data planned list + Maine PDF parse (fishing **board**, not the map GIS) |
| `src/lib/fishing/tide-stations.ts` | Staten Island / Sandy Hook only (saltwater board) |
| `src/lib/fishing/tides.ts` | NOAA CO-OPS datagetter client already in the repo |

Existing GIS property shape (`FishingGisProperties`):

```ts
{
  kind: FishingGisKind;
  name: string;
  source: FishingGisSourceId; // currently 'ny-dec' | 'vt' | 'nh'
  href: string;
  objectId: string;
  water?: string;
  detail?: string; // used today for VT trout_stat only
  state: 'NY' | 'VT' | 'NH';
}
```

Popup today (`gisPopup` in `fishing.ts`): title (`name` or `water` or kind label), kind label, optional `detail`, optional `water` if different from name, source link from `FISHING_STATE_ATTRIBUTION`, then "Planning use only. Do not trespass."

Client fetch today: if one source's `fetch` throws, the whole `try/catch` swallows the update. A 4xx/5xx returns an empty collection for that source (good) but does not keep the last-good layer for that source. Improve this in Phase 1.

### 2.2 Source registry (add this; this is the main design change)

Add `src/lib/fishing/fishing-source-registry.ts` and make the route + client routing a thin lookup. **Adding a state after Phase 1 should not require editing `route.ts` by hand.**

```ts
export type FishingGisSourceId =
  | 'ny-dec' | 'vt' | 'nh' | 'ma' | 'pa' | 'ct' | 'ri' | 'me' | 'nj';

export type FishingState = 'NY' | 'VT' | 'NH' | 'MA' | 'PA' | 'CT' | 'RI' | 'ME' | 'NJ';

export type FishingSourceDef = {
  id: FishingGisSourceId;
  state: FishingState;
  attribution: string;          // short map credit, e.g. 'MassWildlife / MassGIS'
  infoUrl: string;              // official public page, not a raw REST URL
  loader: (opts: { bbox: string; zoom: number }) => Promise<FishingGisLoadResult>;
  activeForBbox: (bbox: string) => boolean;
  cacheSeconds?: number;        // default 86_400; shorter for live stocking joins
};
```

Keep a per-state loader file (`src/lib/fishing/ma-fishing.ts`, `pa-fishing.ts`, and so on) that exports `loadXFishing` and `xFishingActiveForBbox`, same pattern as `vt-fishing.ts` / `nh-fishing.ts`. Register them in the registry. `route.ts` does `getSource(params.source)` or 404.

Extend `STATE_VIEW_BOUNDS` in `src/lib/backcountry/state-bbox.ts` (shared with Backcountry — do **not** break existing NY/NH/VT/MA envelopes). Starting insets (WGS84 west, south, east, north). Tighten against official outlines if a border bbox is noisy, but start here:

```ts
CT: [-73.73, 40.98, -71.78, 42.05]
RI: [-71.90, 41.14, -71.11, 42.02]
ME: [-71.08, 42.97, -66.90, 47.46]
NJ: [-75.58, 38.85, -73.88, 41.36]
PA: [-80.55, 39.72, -74.69, 42.52]
```

`FishingGisProperties.state` and `source` unions must be extended together. `SOURCE_RANK` in `fishing-gis-client.ts` today is `{ nh: 0, vt: 1, 'ny-dec': 2 }` (lower wins). Keep "official state fish-and-game / DEC / PFBC / DEP wins over generic recreation lists." New sources default to rank 0 (their own official layer). Cross-state point dedupe stays **off** unless both points are within 45 m **and** on a shared border water (see §5.6). Different states can show two launches on opposite banks of the Delaware — that is correct.

### 2.3 Shared loader conventions (copy these; do not invent a second ArcGIS client)

Use `queryArcgisGeoJson` from `@/lib/backcountry/arcgis-geojson`. Pass `tuning: { zoom, bbox }`, `outSR` is already 4326, simplification already applied. Set `resultRecordCount` per kind (see caps in §5.5). Set `omitResultRecordCount: true` only when the host rejects pagination (already needed for VT atlas; also observed on VT tourism layer 163 and VT family-fishing 53).

Per-layer loader spec, same shape as `vt-fishing.ts` `LayerSpec`:

```ts
{
  serviceRoot, layerId, kind, where, outFields, nameFields, fallback,
  minZoom, cap?, noPaging?, href?, detailFields?
}
```

Feature ids: `{statePrefix}-{kind}-{objectId}` (`nyf-`, `vtf-`, `nhf-`, `nhg-`, `maf-`, `paf-`, `ctf-`, `rif-`, `mef-`, `njf-`).

`href`: prefer a per-feature official URL when the attributes have one (`LINK`, `WEBLINK`, `FeatureDetailURL`, `STREAMS_MAP_LINK`, `GOOGLE_MAP`). Use `Ftr_Page` only if it is an official page — **do not** use the PFBC Google-search `Ftr_Page` as the source link. Otherwise the state's `infoUrl`.

`detail`: a short plain-language line built from regulation / access-type / last-stocked / pier-or-ramp fields. Do not dump raw field names into the popup.

### 2.4 New and reused kinds

Reuse existing kinds whenever the meaning matches. Add kinds only when the legend needs a new category. Proposed kind map:

| Kind (existing unless noted) | Use for |
|---|---|
| `trout_stream` | NY inland trout reaches, MA coldwater fisheries (CFR) |
| `wild_trout` | VT wild brook waters, PA Class A, PA wilderness trout, ME Heritage Fish Waters. **Do not** pour PA "natural reproduction with tributaries" (33,338 lines) into this |
| `special_regulation` / `special_regulation_lake` | NY / VT / PA special-reg lines and lakes, CT Fisheries Management Area lines and polygons (filter so the map is not a red tangle — see open question) |
| `restricted_stream` / `restricted_lake` | VT restricted waters only (no equivalent found in other states as a dedicated layer) |
| `pfr_access` | NY public fishing rights polygons only |
| `streambank_fishing` | VT riparian/streambank parcels only |
| `stocked_stream` / `stocked_lake` / `kids_pond` | NH + MA + PA 2026 stocked sections + NJ / CT / RI stocked waters. Kids ponds stay NH unless another state has an official kids-pond layer (none found) |
| `fishing_access` / `boat_launch` / `fishing_pier` / `dec_parking` | Access sites. Map pier vs launch vs generic access from attributes. `dec_parking` can stay NY-specific or be generalized later; do not rename in the first PR |
| `coastal_access` (**new**) | ME coastal public access, CT coastal public access, RI CRMC shoreline, NJ saltwater access (and NJ public-access points that are coastal) |
| `tide_station` (**new**, Phase 7, only if Jake says yes) | NOAA CO-OPS stations |
| `lake_guide` (**new**, optional, NH first) | NH Freshwater Fishing Guide polygons, styled by `FISHERY` (Coldwater / Warmwater / Cold/Warm). Skip blanks |

Do **not** add kinds for hatcheries, license vendors, hunting, or survey points.

### 2.5 Caching, errors, tests

- Default cache remains **86,400 s** (`unstable_cache` + `Cache-Control: public, s-maxage=86400, stale-while-revalidate=3600`), keyed by `fishing-${source}` + bbox + zoom bucket, same as today.
- Shorter TTL (6–12 h) only for loaders that join **current-season stocking dates** (MA joined view, CT stocked waters `STOCKING_TABLE_STOCKDATE`, NJ schedule tables).
- Tide predictions (if added): 1–6 h, not 24 h.
- **Per-source failures must not blank the whole Fishing GIS overlay.** API loader: wrap in try/catch, return `emptyFishingGisLoad()` plus `{ degraded: true, degradedReason?: string }` on failure (extend the type; client may ignore the flag). Client `fetchGisViewport`: try/catch **per source**, merge successes, keep last-good features for a failed source if you already have them in hook state.
- Tests: unit tests with **recorded fixtures** (committed GeoJSON or query JSON under e.g. `src/lib/fishing/fixtures/`, no network in CI). Live smoke stays behind `FISHING_LIVE_TEST=1` or `CI !== 'true'`, same pattern as `ny-dec-fishing.test.ts` and `vt-nh-fishing-load.test.ts`.
- A small script `scripts/fishing-live-smoke.ts` (or a node:test file gated the same way) that hits each registered source for the test bboxes in §7 and prints counts. Do not run it in default CI.

---

## 3. Per-state source tables (verified 30 Nov 2026)

Convention for every table: **URL is the service root or layer URL actually fetched.** `max` is `maxRecordCount`. `page` is whether `resultRecordCount=1` succeeded. `count` is statewide `returnCountOnly`. Test bboxes are WGS84 `w,s,e,n`.

### 3.1 New York (already on the map — leftovers only)

**Service (verified):** `https://gisservices.dec.ny.gov/arcgis/rest/services/dil/dil_water_activities/MapServer`  
Layers: [0] Inland Trout Stream Fishing (polyline, 452), [1] Additional Regulations Apply (polyline, 26), [2] Stream Access (polygon, 3,811), [3] Parking Areas (point, 651), [4] Fishing Pier/Platform (point, **32**), [5] Boat Launches (point, 803).  
`maxRecordCount` 1000, pagination works. Query with `inSR=4326&outSR=4326` as the existing loader already does.  
Info: `https://www.dec.ny.gov/outdoor/fishing.html` and the trout-map guide `https://dec.ny.gov/things-to-do/freshwater-fishing/places-to-fish/trout-stream-fishing-map-guide`.  
Test bboxes already in code: Ausable `-74.05,44.15,-73.65,44.45`; Catskills `-75.05,41.85,-74.00,42.25`. Catskills at z11 was previously measured at about 191 KB.

**Layer 0 fields worth showing (these already exist on the service, but `ny-dec-fishing.ts` `LINE_OUT` currently omits most of them):**

`OBJECTID, REACHID, WATER, DESCRIPTION, MGMTCAT, SPEREGAREA, HARVESTREG, CRREG, LENGTH_MILES, RESTRICTIONS, COMMENTS, SCHEDULE, TOTALTROUT, STOCKEDSPECIES`

`MGMTCAT` values observed: `Stocked`, `Stocked-Extended`, `Wild-Quality`, `Wild-Premier`, `Other`. This **is** the Catskill / statewide wild-trout classification. There is no separate "Catskill wild trout" layer. Style can stay one `trout_stream` color, but the popup must show `MGMTCAT`, harvest text, catch-and-release text, stocking schedule and species when present.

**Leftovers — verified decision:**

| Item | Finding |
|---|---|
| Stocking by water | **Already on layer 0** as `SCHEDULE`, `TOTALTROUT`, `STOCKEDSPECIES`. Add to `outFields` and `detail`. NY Open Data planned list remains the stocking **pins** on the board/map places |
| Regulations by water | **Already on layer 0** as `HARVESTREG`, `CRREG`, `RESTRICTIONS`. Add to popup with the existing "Planning use only" line. Link the official regulations page, do not treat the text as legal advice |
| Hatchery locations | **Not found** as a GIS layer under `gisservices.dec.ny.gov` `dil/*` or `opsrec` (opsrec folder is empty). `dil_permits_and_regs` is environmental permits, not hatcheries. DEC lists 12 hatcheries on `https://dec.ny.gov/things-to-do/freshwater-fishing/hatcheries` only. Do not geocode unless Jake asks |
| Catskill wild trout | **Already in layer 0** via `MGMTCAT` (e.g. Mongaup Creek, Beaver Kill trib Wild-Quality reaches). No extra layer |
| Great Lakes tributaries | Official trout-map guide says Great Lake and Finger Lake tributary regulation sections are **outside the scope** of this map; PFR along them is still shown in layer 2. No dedicated tributary-fishing GIS found. `hvnrm_streams_and_watersheds` layer 9 "DEC Stream Classification and Trout Status" is a **water-quality / trout-status** layer (19,435 lines) — not fishing access, too heavy, skip |
| DEC fishing hotspots | **Not found** on dil water or land activity services |
| Piers | 32 statewide, confirmed. Not a bug |

**NY Open Data parking** (already wired): `https://data.ny.gov/Recreation/Public-Fishing-Rights-Parking-Areas/9vef-6whi`. Keep the 45 m merge.

### 3.2 Vermont (already on the map — leftovers)

**Services (verified):**

- Tourism access: `https://anrmaps.vermont.gov/arcgis/rest/services/Open_Data/OPENDATA_ANR_TOURISM_SP_NOCACHE_v2/MapServer/163` — Fishing Access Areas, 206 points. **Pagination rejected** (`pagination_works=false`). Same 206-count as atlas layer 2.
- Fish & Wildlife atlas: `https://anrmaps.vermont.gov/arcgis/rest/services/map_services/MAP_ANR_ANRATLASFISHWILDLIFE_WM_NOCACHE/MapServer`  
  Already used: 31, 32, 46, 47, 49, 21.  
  Leftover layers verified:

| Layer | Name | Count | Notes |
|---|---|---|---|
| 2 | Fishing Access Areas | 206 | Duplicate of tourism 163. **Do not load both** |
| 3 | Parking | 205 | 0 in the Battenkill test bbox. Optional later; would need dedupe against access points |
| 51 | Fish and Wildlife Facilities | 15 | Hatcheries / offices. Light, optional point layer |
| 52 | Fish Stocking Locations (2021) | 250 | **Still stale. Keep skipped** |
| 53 | Family Friendly Fishing | 25 | Pagination rejected. Optional kids/family points. Open question |
| 54 | Chittenden County Fishing | 10 | County-only. **Skip** |
| 21 | Riparian Lands | 342 | Already filtered to Streambank / Shore Fishing / Riparian. Keep |

**Access popup gap:** tourism 163 already requests `AccessName,WaterBody,Town,County,AccessType,RampType,Dock` but the popup does not show type/ramp/dock or the species flags (`BrookTrout`, `BrownTrout`, and the rest). Map those into `detail` (for example: "Boating/Fishing · Concrete plank ramp · Dock: no · Brook trout, rainbow trout").

Info: `https://anr.vermont.gov/maps-and-mapping/vt-anr-gis`. Battenkill test bbox already in code: `-73.75,42.95,-73.05,43.35`.

### 3.3 New Hampshire (already on the map — leftovers + the duplicate bug)

**Verified services:**

| Service | URL | Notes |
|---|---|---|
| NHFG access | `https://services8.arcgis.com/hg1B9Egwk1I5p300/arcgis/rest/services/nh_access_sites/FeatureServer/0` | 967 points, max 1000, pagination OK, copyright "NH Office of Planning and Development and NH Fish and Game Department, 2025." Fields include `FACILITY,WATER_BODY,TOWN,COUNTY,ACCESS_TYP,RAMP,DOCK` |
| GRANIT access | `https://nhgeodata.unh.edu/hosting/rest/services/Hosted/CSD_RecreationResources/FeatureServer/0` | 990 points unfiltered; current where `prim_use IN ('Boat','Cartop') OR dock IN ('Y','y')` is correct |
| Stocking | `https://services8.arcgis.com/hg1B9Egwk1I5p300/arcgis/rest/services/FishStocking_view/FeatureServer` | [2] StockedStreams, [3] StockedLakes, [1] Kids Ponds. Already used |
| Freshwater Fishing Guide | `https://services8.arcgis.com/hg1B9Egwk1I5p300/arcgis/rest/services/NH_Freshwater_Fishing_Guide/FeatureServer/0` | **1,162 lake/pond polygons**, max 1000 (must page or cap). Copyright "NH Fish and Game Department, Inland Fisheries Division, 2026." Fields: `WB_NAME,ALT_NAME,TOWN,FISHERY,SPECIES,ACCESS,NOTES1,DIRECTNS,DEPTHAVG,DEPTHMAX,ACRES,BATHYMAP,CONTACT`. `FISHERY` counts: Coldwater 163, Warmwater 276, Cold/Warm 127, blank 596 |
| Brook_Trout | `https://services8.arcgis.com/hg1B9Egwk1I5p300/arcgis/rest/services/Brook_Trout/FeatureServer/0` | 3,560 **survey presence/absence points**, 90 fields. Scientific, not a fishing layer. **Skip** |
| wshd_streams | `https://services8.arcgis.com/hg1B9Egwk1I5p300/arcgis/rest/services/wshd_streams/FeatureServer/0` | 165 lines, **0 in the White Mountains test bbox**. Not the missing statewide ebt layer |
| Saco_ebtjv_Watershed_view | `https://services8.arcgis.com/hg1B9Egwk1I5p300/arcgis/rest/services/Saco_ebtjv_Watershed_view/FeatureServer` | Saco watershed project only (layer 7 SacoStreams = 5,052). **Not statewide. Skip** |

**Statewide NH `ebt='P'` wild brook trout reaches: not found.** Do not invent one.

Info: `https://www.wildlife.nh.gov/fishing`, GRANIT `https://www.granit.unh.edu/`. White Mountains test bbox already in code: `-71.4,44.0,-70.9,44.35`. Gorham check bbox used in this research: `-71.25,44.35,-71.15,44.45`.

#### NH duplicate access (the 215 m Gorham case) — proposed rule, based on live data

In the Gorham bbox, NHFG returns four differently named sites. GRANIT returns **two** points both named "Gorham Hydroelectric Station":

- One coincides with the NHFG point (**0 m**).
- The other is **212 m** east, same name, same water (Androscoggin River).

Today `dedupeNhAccess` only drops a GRANIT point if it is within **45 m of an NHFG point**. The second GRANIT point survives. This is an **intra-GRANIT same-name duplicate**, not an FG-vs-GRANIT 45 m miss.

Statewide same-name analysis (NHFG 967 vs GRANIT filtered 574; names normalized, whitespace-collapsed, case-insensitive):

| Distance, same name, FG vs nearest GRANIT | Count | Action |
|---|---|---|
| < 45 m | 519 | Already collapsed |
| 45–100 m | 1 (Cocheco River Paddle Launch, 86 m, both Rochester) | Should merge |
| 100–200 m | 0 | — |
| 200–300 m | 0 FG-vs-GRANIT; **1 intra-GRANIT** (Gorham Hydroelectric Station, 212 m) | Should merge |
| 300–500 m | 4 (state parks: White Lake 322, Pawtuckaway 393, Bear Brook 399, Franconia Notch 494) | **Do not merge** — often a beach vs a ramp on a large property |
| > 500 m | many generic names ("Boat Landing", "Pillsbury State Park") | Do not merge |

45 different-name pairs sit in the 45–300 m band (e.g. "Ellacoya State Park Beach" vs "Ellacoya State Park Boat Access" at 274 m). Raising the **global** threshold to 300 m would wrongly collapse distinct sites.

**Implement this rule in `dedupeNhAccess` (and add tests with the Gorham + Cocheco + Ellacoya fixtures):**

1. Keep the 45 m any-name rule (FG wins over GRANIT).
2. Also collapse **normalized same name + same waterbody (if both have one) + distance < 300 m**. Prefer NHFG over GRANIT; if both are GRANIT, keep one.
3. Also run an intra-source pass for GRANIT (and NHFG) same-name pairs under 300 m. The Gorham leftover is GRANIT-GRANIT.
4. Do **not** merge different names over 45 m, even at the same park.
5. Do **not** merge same-name pairs ≥ 300 m (state-park scale).

### 3.4 Massachusetts (next easy state)

All three named endpoints verified, no key, pagination works, `maxRecordCount` 2000, query `inSR=4326` works. Test bbox used: Berkshires / Deerfield–Westfield `-73.05,42.35,-72.55,42.70`.

**1) Coldwater streams (CFR)**  
`https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/AGOL/DFW_CFR/FeatureServer/0`  
Name: MA DFW Coldwater Fisheries Resources. Polyline. **1,277** statewide, **281** in the test bbox. Native SR `wkid 26986` (MA State Plane). Copyright: Massachusetts Division of Fisheries and Wildlife. Fields: `OBJECTID, SARIS_ID, STREAMNAME, Shape__Length`. Display `STREAMNAME`.  
Kind: `trout_stream`. Popup: stream name, "Coldwater fishery (MassWildlife)", href MassWildlife CFR / MassGIS page.  
License: MassGIS public data; attribute MassWildlife / MassGIS. Existing Backcountry code already cites `MA_LICENSE_URL = https://www.mass.gov/info-details/massgis-data-downloads`.

**2) OFBA access (includes 14 sport fishing piers)**  
`https://services1.arcgis.com/hGdibHYSPO59RG1h/arcgis/rest/services/Office_of_Fishing_and_Boating_Access_Sites/FeatureServer/0`  
Points, **282** statewide, 5 in the inland test bbox (more on the coast). Copyright: DFG OFBA / MassGIS. Display `FACNAME`.  
Important fields: `FACNAME, FACILITY_TYPE, RAMPTYPE, TOWN, OFBA_ID, MAINTRESP, GOOGLE_MAP, PONDMAP_LINK, NOLANES, NORAMPS, FEE, RESTRICTED, PARKING, COMMENTS, FISH_CODES, COASTAL_ACCESS, BARRIER_FREE`.  
`FACILITY_TYPE` coded domain (verified):

| Code | Meaning | Count |
|---|---|---|
| A | General Access | 66 |
| B | Fisherman Access | 105 |
| C | Cartop Access | 46 |
| D | Canoe Access | 30 |
| E | Sport Fishing Pier | 7 |
| F | Shore Fishing Area | 12 |
| plus combos `A,E` (4), `A,E,F` (1), `B,F` (4), `C,E` (1), `C,F` (3), `D,F` (2), `E,F` (1) | | |

**Sport fishing pier (code contains `E`): 14 sites.** Confirmed. Map `E*` → `fishing_pier`; ramp types Concrete (165) / Cartop (82) / Gravel / Other → `boat_launch` when a ramp exists; otherwise `fishing_access`. Coastal yes = 75, no = 207.  
Popup: name, town, decoded facility type, ramp type, fee/restricted, barrier-free, fish codes if present, pond-map link if official.

**3) Current stocking (joined view)**  
`https://services1.arcgis.com/7iJyYTjCtKsZS1LR/arcgis/rest/services/Stocking_Waterbodies_(Joined_View)/FeatureServer/1`  
Points, **553**, 56 in the test bbox. Pagination OK. Related table [0] `Trout_Stocking_Activities_StatsTable`.  
Fields: `STK_WB_ID, SARIS_PALIS, Waterbody, Alt_name, Town_1, Water_Town_Label, Season, District, Planned, Stocked_Date_min, join_count`.  
`Season`: Spring 407, Both 146. `Planned`: N 425, Y 128.  
Kind: `stocked_lake` or `stocked_stream` if you can tell from the join; if not, use `stocked_lake` for the point and say "Stocked water" in the popup.  
Popup must distinguish **planned** (`Planned=Y`) vs **already stocked** (`Stocked_Date_min`). Shorter cache TTL (6–12 h) in season.  
Info: `https://www.mass.gov/info-details/trout-stocking-report`.

### 3.5 Pennsylvania (richest trout data — do as its own preview)

**Preferred access layer (verified, richer than PASDA Access):**  
`https://services8.arcgis.com/qnunbWxvlJsj1oVm/arcgis/rest/services/Fishing_and_Boating_Access/FeatureServer/20`  
Name: Water Access. Points. **1,125** statewide, 12 in the Poconos test bbox `-75.30,40.95,-74.90,41.30`. max 2000, pagination OK, copyright Pennsylvania Fish and Boat Commission.  
Fields (truncated names on this host): `ACC_NAME, WATERBODY, MUNICPAL, COUNTY, OWNER, OWNERSHIP, FEE, PIER, SHORE_FISH, PARKING, TLR_PARK, RAMP, RAMP_PAVE, DOCK, ACCESSABLE, HP_FullDes, Parking_Fu, Lat, Long_`.  
Counts: **PIER=Y 118**, RAMP=y 699, SHORE_FISH=y 866, DOCK=Y 297.  
Map PIER=Y → `fishing_pier` (mention a ramp in `detail` if both exist). RAMP=y and no pier → `boat_launch`. Else `fishing_access`.  
**Do not** use `Ftr_Page` as the official href — samples are Google searches. Use `https://www.pa.gov/agencies/fishandboat` or a stable official per-site URL if you find one.

**PASDA PAFishBoat (verified canonical host):**  
`https://mapservices.pasda.psu.edu/server/rest/services/pasda/PAFishBoat/MapServer`  
`maxRecordCount` 1000, pagination works, native SR `4269`. Copyright on layers: Pennsylvania Fish and Boat Commission.  
**Do not use** `https://maps.pasda.psu.edu/arcgis/rest/services/pasda/PAFishBoat/MapServer` — live fetch returned HTTP 200 with `error.code=500`, "Service pasda/PAFishBoat/MapServer not started".

Layer IDs are **dated** and will change when PFBC republishes. Always discover by **layer name**, not by a frozen id. IDs below were live on 30 Nov 2026:

| ID | Name | Geom | Count | Use? |
|---|---|---|---|---|
| 0 | Access 202611 | point | 401 | **No** — AGOL layer 20 (1,125) is the better access set. 0 in the Poconos test bbox |
| 3 | Stocked Trout Waters 202603 | line | 1,061 | Prefer 26 (year 2026) if they overlap; verify in the loader and pick the 2026 section layer as source of truth |
| 9 | Class A Streams 202608 | line | 1,361 | **Yes** — `wild_trout`. Best wild-trout layer in the set |
| 11 | Best Fishing Waters Streams 202411 | line | 216 | Optional, lower priority. Open question |
| 12 | Best Fishing Waters Lakes 202411 | point | 63 | Optional |
| 14 | Fishing Special Regulation Lakes 202603 | polygon | 123 | **Yes** — `special_regulation_lake` |
| 15 | Fishing Special Regulation Streams 202603 | line | 493 | **Yes** — `special_regulation` |
| 22 | PFBC Properties 202512 | polygon | 380 | Optional fill at high zoom; not a fishing-rights easement |
| 24 | Hatcheries 201708 | point | 13 | Optional, light |
| 25 | Trout Natural Reproduction 202608 | line | **6,224** | Open question — dense. If yes, minZoom 11 and cap 800 |
| 26 | Trout Stocked Sections 2026 | line | 1,031 | **Yes** — `stocked_stream` (current year) |
| 31 | Wilderness Trout Streams 202210 | line | 134 | **Yes** — `wild_trout` (detail: "Wilderness trout") |
| 32 | Erie Tributaries 202411 | line | 18 | Optional, Lake Erie only |
| 36 | Trout Natural Reproduction with Tributaries 202505 | line | **33,338** | **Skip** — too heavy |

`CountyGuides` at `https://fbweb.pa.gov/arcgis/rest/services/PFBC_Map_Services/CountyGuides/MapServer` is a website support map that **duplicates** Class A / access / special regs / hatcheries. Use PASDA + the AGOL access layer as canonical. `fbweb.pa.gov` is a fallback only.

Popup fields (from Class A / stocked / special-reg samples): prefer water/stream name, regulation text if present, county, and the official PFBC page. Record fixtures so field names (they vary by layer: `WtrName`, `GNIS_NAME`, `SECTION`, etc.) stay exact.

Info: PFBC / pa.gov fishandboat. Attribution: "Pennsylvania Fish and Boat Commission (PASDA)".

### 3.6 Connecticut

Org (499 services, no key): `https://services1.arcgis.com/FjPcSmEFuDYlIdKC/arcgis/rest/services`. Test bbox (Farmington / Housatonic): `-73.20,41.55,-72.70,41.95`. Many layers are in CT State Plane (`wkid 102656` / `2234`); `inSR=4326` still returned sensible counts for launches and stocked waters.

| Layer | URL (FeatureServer/0 unless noted) | Geom | Count | Bbox | Use |
|---|---|---|---|---|---|
| All DEEP boat launches | `.../Connecticut_DEEP_Boat_Launches/FeatureServer/0` | point | **117** | 9 | **Yes** — this already combines trailered + cartop. Fields: `LAUNCHNAME, LAUNCHTYPE, ACCESS_ID, LINK` (official per-site page — use as `href`). `LAUNCHTYPE` e.g. Trailered |
| State trailered only | `.../DEEP_State_Trailered_Boat_Launches/FeatureServer/0` | point | 92 | 9 | Do not also load (subset) |
| State cartop only | `.../DEEP_State_Cartop_Boat_Launches/FeatureServer/0` | point | 25 | 0 | Do not also load (subset) |
| CT_Cartop_Boat_Launches | `.../CT_Cartop_Boat_Launches/FeatureServer/0` | point | 30 | 0 | Skip unless you confirm it adds non-state sites not in the 117 |
| Stocked lakes | `.../Connecticut_Stocked_Lakes/FeatureServer/0` | polygon | 111 | 17 | **Yes** — `stocked_lake` |
| Stocked streams | `.../Connecticut_Stocked_Streams/FeatureServer/0` | line | 232 | 36 | **Yes** — `stocked_stream`. Fields include `STREAMS_WATERBODY, STREAMS_MAP_LINK, STOCKING_TABLE_ACTIVE_SITE, STOCKING_TABLE_STOCKDATE, STOCKING_TABLE_MGT`. Filter or label inactive; show last stocked date |
| Stocking sites | `.../CT_Fisheries_Stocking_Sites/FeatureServer/0` | point | **2,375** (many inactive) | 367 | **Filter `active='Y'`**. Sample row was `active=N`, "Dropped 2015 - no reported use". After filter, use as optional stocking points or skip if the stocked line/poly layers are enough |
| Fisheries Management Area lines | `.../Fisheries_management_Areas/FeatureServer/0` | line | 3,260 | 385 | **Yes, carefully** — `special_regulation`. Fields: `STREAM, FISH_TYPE, MGMT_AREA, COMMENT`. Sample includes "Bass Management Lake" on a river. Filter or style by `FISH_TYPE` / `MGMT_AREA` so the map is not a red tangle. Cap 800–1000, minZoom 10 |
| FMA polygons | `.../Fisheries_management_Areas/FeatureServer/1` | polygon | 552 | 48 | **Yes** — `special_regulation_lake`. Same fields plus `LAKE` |
| Coastal public access | `.../CT_Coastal_Public_Access_Sites/FeatureServer/0` | point | 357 | 0 in inland bbox (expected) | **Yes** — `coastal_access`. Native SR 2234. max 2000 |
| Enhanced_Fishing_1 | `.../Enhanced_Fishing_1/FeatureServer/0` | point | 45 | 0 in inland bbox; extent is southern CT / sound | Optional |
| Fishing_Areas_App | `.../Fishing_Areas_App/FeatureServer/0` | polygon | 314 | 0 in inland bbox; extent y corresponds to about 40.95–41.40 | Optional, inspect meaning before shipping (name is vague; 42 fields) |
| Trout stamp 2018 | `.../CT_Trout_Stamp_Required_Areas/FeatureServer/0` | point | 70 | 17 | Skip or popup-only — dated 2018 |
| Cold water habitat sites | `.../Cold_Water_Sites_Set/FeatureServer/0` | point | 792 | 141 | Scientific habitat, not a fishing-access layer. **Skip** |
| Salt Water Limit | `.../Salt_Water_Limit/FeatureServer/0` | line | 453 | 0 inland | Optional context line at high coastal zoom, not required to finish |

Full org prefix: `https://services1.arcgis.com/FjPcSmEFuDYlIdKC/arcgis/rest/services`. Copyright on these services is generally "CT DEEP" / "CTDEEP". Attribute "CT DEEP". Info: `https://portal.ct.gov/deep/fishing`.

### 3.7 Rhode Island

**Verified:** `https://risegis.ri.gov/hosting/rest/services/ridem/Outdoor_Recreation_Map_v4/FeatureServer`  
(The paths `risegis.ri.gov/arcgis/...` and `.../server/rest/services` returned 404. Use `/hosting/rest/services/ridem/...`.)  
max 2000, pagination OK, native SR 102100 / 3857, keywords "Recreation, Conservation Land, Hunting, Fishing". No copyright text — still attribute **RI DEM**. Test bbox was nearly statewide `-71.90,41.30,-71.10,42.05`.

| ID | Name | Geom | Count | Use |
|---|---|---|---|---|
| 1 | Fishing - Access | point | 206 | **Yes** — `fishing_access` / launch/pier if fields say so |
| 2 | CRMC Public Shoreline Access | point | 230 | **Yes** — `coastal_access` |
| 3 | Fishing - Stocking Location | point | 133 | **Yes** — stocking points |
| 4 | Fishing - Trout Stock River | line | 104 | **Yes** — `stocked_stream` |
| 5 | Fishing - Trout Stock Lake | polygon | 45 | **Yes** — `stocked_lake` |
| 13 | Salt Water Beach | point | 39 | Optional, leisure not specifically fishing |
| 0 | License Vendor | point | — | **Skip** |

Record layer 1/3/4/5 field names from fixtures (layer 3 has only 5 fields; 4 has 9; 5 has 14). No special-regulation layer found on this service.

Info: `https://dem.ri.gov/natural-resources-bureau/fish-wildlife`.

### 3.8 Maine

**Boat launches (verified):**  
`https://services1.arcgis.com/RbMX0mRVOFNTdLzd/ArcGIS/rest/services/Maine_GeoLibrary_Structure/FeatureServer/1`  
Name: Maine_Boat_Launches_GeoLibrary. **578** points, 9 in the Rangeley bbox `-70.80,44.75,-70.30,45.15`. max 2000, pagination OK. Native SR 26919. Copyright: credit the data source / originator.  
Fields: `FILE_NO, WATER_BODY, MCD, COUNTY, OWNSHIP, S_or_L, TYPERAMP, WIDRAMP, LNGTRAMP, GRADE, TYPE, TIDE_COMBO, FLOATS, RIGPARK, VEHPARK, TOILETS, ADA, Latitude, Longitude`.  
Popup: water body, town (`MCD`), owner, ramp type, tide combo (All-Tide / Part-Tide / Freshwater), ADA, parking. Kind: `boat_launch`.

**Heritage Fish Waters (verified, but not under the guessed standalone URL):**  
Standalone names tried and **failed**:

- `https://services1.arcgis.com/RbMX0mRVOFNTdLzd/arcgis/rest/services/Maine_Heritage_Fish_Waters/FeatureServer/0` → Invalid URL
- `https://services6.arcgis.com/HvbabY0grzgZwGW1/ArcGIS/rest/services/Heritage_Waters/FeatureServer/0` → Invalid URL

**Working layer:** `https://services1.arcgis.com/RbMX0mRVOFNTdLzd/arcgis/rest/services/Maine_Stream_Habitat_Viewer/FeatureServer/13`  
Name: Heritage Fish Waters. Polygon, **582**, 18 in Rangeley. max 2000 (service max 5000). Copyright on the parent service: Maine Department of Inland Fisheries & Wildlife, US Fish and Wildlife Service.  
Fields: `OBJECTID, Pond_Name, WATCODE, Heritage_Fish, Last_Year_Stocked`. Sample: `Heritage_Fish=BKT`, `Last_Year_Stocked=NRS`. Kind: `wild_trout`, detail "Maine Heritage Fish Water".

**Coastal public access (verified):**  
`https://services1.arcgis.com/RbMX0mRVOFNTdLzd/arcgis/rest/services/Maine_Coastal_Public_Access_Sites_April_2026/FeatureServer` — service description: "Public access sites in Maine approved to share online".  
**Layer id is 74, not 0.** `/0` returned "The requested layer (layerId: 0) was not found."  
Layer 74 `ApprovedSites_AllRegions_030426`: **816** points, 71 in the Portland/Sebago-coast bbox `-70.40,43.70,-70.00,43.95`. 81 fields — pick name, town, access type, and any fishing/boat flags in the fixture; do not ship all 81 in `outFields`. Kind: `coastal_access`. Prefer the April 2026 service over the March 2026 copy.

**Stocking GIS:** **None found.** Keep the existing official PDF parse for the fishing board (`https://www.maine.gov/ifw/docs/current_stocking_report.pdf`). Do not scrape a second source.

**Skip / restricted:**

| Item | Why |
|---|---|
| `gis.maine.gov/arcgis/rest/services/ifw` | Live fetch returned **`Token Required` (499)**. Out of scope |
| `Lake_Access_AGOL` layer 0 `Lake_Access_Private` | 325 points. Service description: **"Locations of non-public lake access points in Maine for use by sampling teams."** Do not show on a public map |
| `Wild_Brook_Trout_Habitat` / "Wild Brook Trout Presence" | **56,160** polygons (822 in Rangeley). Scientific habitat, too heavy, would clutter topo. Heritage Waters is the official designated list |
| Maine_Stream_Habitat_Viewer layers 0–12, 14–20 | Restoration / salmon habitat / waterfowl. Not needed to finish Fishing. Layer 14 Brook Trout Habitat is still 18,780 polygons — skip |

Info: `https://www.maine.gov/ifw/fishing-boating/fishing/` and Maine GeoLibrary.

### 3.9 New Jersey

**Verified:** `https://mapsdep.nj.gov/arcgis/rest/services/Features/Environmental_admin/MapServer`  
Copyright: NJDEP. max 2000, pagination works. Test bboxes: north Jersey trout `-75.15,40.70,-74.65,41.15`; coast / Sandy Hook `-74.20,39.90,-73.90,40.20`.

| ID | Name | Geom | Count | Use |
|---|---|---|---|---|
| 35 | Trout Stocked Streams | line | **95** | **Yes** — `stocked_stream`. Midpoints layer 34 is the same 95 as points; skip 34 |
| 36 | Trout Stocked Lakes | polygon | **86** | **Yes** — `stocked_lake`. Centroids 33 are the same 86; skip 33 |
| 22 | Great Fishing Close to Home (points) | point | **290** | **Yes** — `fishing_access`. `BOAT_RAMP=Y` **94**, `CAR_TOP_LAUNCH=Y` **167**. Fields: `WATERBODY, NEAREST_TOWN, OWNER, OUTBOARD_ALLOWED, PERMIT_REQ, CONTACT, ACRES` |
| 21 | Great Fishing Close to Home (waterbodies) | polygon | 290 | Optional fill of the same 290 waters; points are enough if the map is busy |
| 7 | NJ Public Access Locations | point | **3,927** (FISHING=Yes **3,476**; PIER=Yes **140**; BOATLNCH=Yes **137**) | Use with a filter — see below. 0 in the inland north-Jersey bbox (coastal-heavy, as expected) |
| 31 | Saltwater Fishing Access Sites | point | **218** | **Yes** — `coastal_access`. Copyright NJDEP DFW, edition 20220201 |
| 0 | Ocean Prime Fishing Areas | polygon | 654 | Optional, open question (offshore polygons) |
| 9 | Artificial Reef Sites | polygon | 20 | Optional, light |
| 42 | Artificial Reef Deployments | point | **3,828** | **Skip** — clutter |
| table 37 | Trout Stocking Schedule (Lakes, Ponds, and Reservoirs) | table | 36 | **Yes** — join or popup by water name |
| table 38 | Trout Stocking Schedule (Streams and Rivers) | table | 22 | **Yes** — same |

No special-regulation waters layer and no inland fishing-easement layer were found on this service. That is a real gap, not a missed id.

**Public access filter (recommended default, Jake can loosen):** at z8–10 show layer 31 + layer 22 + layer 7 where `PIER='Yes' OR BOATLNCH='Yes'`. At z11+ you may also add `FISHING='Yes'` but cap at 800–1,000 in the viewport so the coast does not turn into a dot carpet. Always keep `REVIEW_TYPE='Public'` if that field is present.

Popup for layer 7: street, municipality, `ACCESS_TYP`, fishing/pier/launch/parking/badge/restroom. Attribution: "NJDEP / NJ Fish & Wildlife". Info: `https://dep.nj.gov/njfw/fishing/`.

### 3.10 License and attribution notes (not legal advice)

Attribute every source in the basemap note and in popups. Verified `copyrightText` values are in the tables above. MassGIS already has a license URL in `src/lib/backcountry/sources.ts`. PASDA / PFBC, CT DEEP, RI DEM, Maine GeoLibrary / MDIFW, NJDEP, NYSDEC, VT ANR, NH GRANIT and NHFG are public agency layers fetched without a key. **Do not** ship private ME lake access. **Do not** use token-gated `gis.maine.gov/ifw`. If a host later adds a click-through license that forbids redistribution of a cached extract, stop and ask Jake — do not argue it away.

---

## 4. Cross-cutting layers

### 4.1 NOAA tides and water temperature — cheap, no key

The repo already talks to CO-OPS in `src/lib/fishing/tides.ts` and `tide-stations.ts`, but those stations are **Staten Island / Sandy Hook only**, for the saltwater board, not the Fishing basemap.

Verified 30 Nov 2026:

- Station catalog (no key): `https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations.json?type=tidepredictions` — 3,502 stations; **702** in a loose Northeast box (lat 38.5–45.5, lon −80 to −66). Too many to draw at once.
- Water-temperature stations: `...?type=watertemp` — 236 total, **41** in that Northeast box (examples: Bar Harbor, Boston area, Bridgeport, Atlantic City, The Battery, Sandy Hook, Cape May, Buffalo, Alexandria Bay).
- Predictions: `https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?station=8443970&product=predictions&datum=MLLW&interval=hilo&units=english&time_zone=lst_ldt&format=json&begin_date=YYYYMMDD&end_date=YYYYMMDD`  
  A call **without** `begin_date`/`end_date` returned HTTP 400. With dates, Boston returned 11 high/low rows (e.g. 30 Nov 2026 3:26 AM ET high 9.529 ft). Public domain.

**Recommendation:** only if Jake says yes (open question). Add `tide_station` points at minZoom 8, cap about 150 per viewport, prefer stations with water temperature when both exist, otherwise a thinned tide-only set at z10+. Popup: next high/low (already have parsing code), water temp when the station supports `product=water_temperature`. Cache 1–6 h. Do not draw 702 dots.

### 4.2 NDBC / NWS buoys — lightweight but optional

NDBC is free and has no key, but most buoys are offshore. Water temp in gauge popups already exists for USGS. **Default: skip buoys on the Fishing basemap.** Mention as a later coastal nice-to-have, not required to finish.

### 4.3 USGS gauges — already present, coverage is curated and thin outside the mountains

`src/lib/fishing/gauges.ts` lists **52 curated sites** (checked into the repo; sites were selected 15–17 Oct 2026): Catskills 20, Whites 7, Adirondacks 5, NJ 5, PA 4, Greens 3, CT 3, MA 3, Maine 2. The fishing **board** and the map river pins use this list, not a live statewide gauge search.

USGS Water Services / the new OGC API (`https://api.waterdata.usgs.gov/`) are still no-key (rate-limited; a free `api.data.gov` key is **not** required and must not be added unless Jake says so). Flow (00060) is broadly available; temperature (00010) is not.

**Recommendation:** keep the curated pins (they are the fishing table). Optionally, at zoom ≥ 10, query the USGS OGC API for additional in-viewport discharge sites and draw them as quieter dots, still linking to `/fishing/{site}` when the site is curated. Do not interpolate temperature. This is Phase 7 and an open question — do not block the state GIS work on it.

### 4.4 Official stocking feeds (free, no key)

| State | Map GIS | Already on the board? |
|---|---|---|
| NY | Layer 0 `SCHEDULE` / `STOCKEDSPECIES` (add to popup). Pins from Open Data planned list | Yes, planned list + month lag on "actual" dataset |
| VT | 2021 atlas layer only — **do not use** | HTML schedule exists but is a fragile form post; leave as a link |
| NH | `FishStocking_view` already on the map | Official page has been bot-blocked from this environment |
| MA | Joined view with `Stocked_Date_min` and `Planned` | Link to MassWildlife report; now can also draw the GIS |
| PA | Trout Stocked Sections 2026 | No board scrape needed |
| CT | Stocked lakes/streams + `STOCKING_TABLE_STOCKDATE`; sites filtered `active=Y` | Link official DEEP stocking pages |
| RI | Stocking locations + trout stock river/lake | Link RIDEM |
| NJ | Layers 35/36 + schedule tables 37/38 | Link NJFW spring stocking page |
| ME | **No GIS.** Keep PDF parse on the board | Yes |

### 4.5 Saltwater, salmon, shad

- NJ saltwater access (218) and CT/RI/ME coastal access: include as `coastal_access`.
- NJ ocean prime fishing areas (654) and 20 reef polygons: optional, open question.
- Maine DMR sea-run alewife / Atlantic salmon habitat layers exist on the Maine GeoLibrary org and look official, but they are **habitat** polygons, easy to misread as "you may fish here," and they were not fully field-audited. **Default: skip** for the Fishing finish; link official DMR/MDIFW pages from coastal popups if useful.
- NY marine regs already live on the saltwater board (`marine-regs.ts`). Do not copy limits onto the basemap except as a link.

---

## 5. UX, legend, and style spec

### 5.1 Legend groups

`FishingLegend` today is a flat list and will overflow once MA/PA/NJ land. Keep one legend, no toggles, but **group** it. Update `FishingLegendEntry` with `group: 'conditions' | 'access' | 'trout' | 'regulations' | 'stocking' | 'saltwater'`. Render a small group heading (`text-caption font-bold uppercase`) then the swatches. Collapse the whole legend on mobile as today. Do not add checkboxes.

Suggested grouping:

1. **Conditions** — River gauge, Lake, Lake & coastal depth
2. **Access** — Fishing / boat access, Boat launch, Fishing pier, Fishing parking, Coastal / shore access
3. **Trout waters** — Trout stream, Wild trout / Class A / Heritage, (optional) NH lake class
4. **Regulations** — Special regulations, Restricted waters, Public fishing rights (NY), Streambank fishing (VT)
5. **Stocking** — Stocked stream, Stocked lake, Kids fishing pond, Stocking (flow-data pins)
6. **Saltwater** — Coastal access, Tide station (if added), optional reefs

Drop state suffixes from labels where the kind is now multi-state ("Trout stream (NY)" → "Trout stream", "Fishing pier (NY)" → "Fishing pier"). Mention state in the popup and the basemap note instead.

### 5.2 Color and symbol (keep the retro palette; extend, don't reinvent)

Current colors in `fishing-meta.ts` are good. Reuse them for the same kinds in new states so a trout stream in MA is the same green as NY. New kinds:

| Kind | Color (proposal) | Symbol |
|---|---|---|
| `coastal_access` | `#2a4a6e` (deeper than inland access `#2a5a6e`) | circle, radius 5 |
| `tide_station` | `#3a6a7a` | smaller circle, radius 4, minZoom 8–9 |
| `lake_guide` Coldwater | `#3d6b4a` fill, opacity like other fills | fill, minZoom 9 |
| `lake_guide` Warmwater | `#6a7a4a` fill | fill |
| `lake_guide` Cold/Warm | `#4a7a5a` fill | fill |

Special-regulation and restricted lines stay dashed (`line-dasharray: [2, 1]`), already in `fishing.ts`. Do not dash ordinary trout or stocked streams.

### 5.3 Shared popup builder

Replace the GIS branch of the current ad-hoc builders with one function, e.g. `buildFishingGisPopup(properties)` in `src/lib/maps/layers/fishing-popup.ts` (or next to `fishing.ts`).

Required lines, in order, plain language, no field-name leftovers:

1. Title (`name`, else `water`, else kind label)
2. Kind label (from a single `GIS_KIND_LABELS` map)
3. Water / town / county if not already in the title
4. `detail` (type, ramp, pier, regulation one-liner, last stocked, heritage species)
5. Longer regulation text only when present, as a caption, prefixed with "Regs (check current):"
6. Official source link, labeled with `FISHING_STATE_ATTRIBUTION[source]`
7. "Planning use only. Do not trespass."

Do not paste a state's full legal code into the popup. If Jake chooses "link out only" for regulation text (open question), skip line 5 and keep the official link.

### 5.4 Attribution

Extend `FISHING_STATE_ATTRIBUTION` and `FishingBasemapNote` with MA, PA, CT, RI, ME, NJ official names and info URLs. The note should stay one compact paragraph, same retro caption style, and still say planning use only / not for navigation. Update map credit in the same PR that first shows that state's features.

### 5.5 Zoom, caps, and size budgets

Keep current defaults unless a layer is heavy:

| Geometry | minZoom (already in meta) | Default cap per request |
|---|---|---|
| Points | 8 | 2,000 |
| Fills | 9 | 800 for large polygons (PFR, heritage, stocked lakes), 2,000 if the statewide set is small |
| Lines | 10 | 2,000, except the heavy list below |

Heavy layers — raise minZoom and lower caps:

| Layer | minZoom | Cap | Why |
|---|---|---|---|
| PA natural reproduction (if Jake says yes) | 11 | 800 | 6,224 statewide |
| CT FMA lines | 10 | 800 | 3,260 lines, mixed management types |
| NJ public access `FISHING=Yes` | 11 | 800 | 3,476 coastal-heavy points |
| ME coastal 816 + CT coastal 357 + RI shoreline 230 | 8 | 2,000 | Fine at normal zoom; still cap |
| NH lake guide polygons | 9 | 800 | 1,162, page if max=1000 |
| NY PFR | 9 | 800 | already |

**Viewport size budget (acceptance):** at zoom 11, a typical regional bbox (Catskills, Battenkill, White Mountains, Berkshires, Poconos, north Jersey, Farmington Valley, Rangeley, RI statewide) should stay in the same order of magnitude as today's measured payloads (roughly **30–200 KB** per source). If a single source exceeds about 250 KB at z11, tighten simplification or caps before shipping. Measure with the live smoke script (`Content-Length` or `JSON.stringify(body).length`). Do not lower `geometryPrecision` so far that streams detach from their true course ("don't sacrifice accuracy when simplifying shapes"). Zoom ≥ 14 already sends `maxAllowableOffset=0` and precision 7.

### 5.6 Cross-state seams (Delaware, Connecticut River, Hudson, Taconics, St. Croix)

- **Lines and polygons are not merged across states.** A special-reg reach on the Delaware may differ on the PA and NJ sides. Showing both, with state in the popup, is correct.
- **Points** (launches, piers, parking): if two official points from different states sit within 45 m with the same name or clearly the same ramp, keep the one whose `state` matches the bank, or keep both if they are on opposite banks (distance often > 45 m). Do not invent a 300 m cross-state merge.
- Bbox gating uses slightly inset state envelopes, so a border viewport correctly requests **both** sources. That is already how NY/VT/NH work along the Taconics and the Connecticut River.

### 5.7 Performance and resilience

- Keep the 350 ms debounce and abort-on-move.
- Parallel `Promise.all` per in-view source, as today.
- Per-source try/catch and last-good data (§2.5).
- If a host rejects `resultRecordCount`, set `noPaging` and a hard cap after fetch (slice), and log once.
- Never block the map on a slow state: `outsideFetch` already has a 20 s timeout; an empty degraded source is better than a hang.

---

## 6. Phased build order (preview PRs)

Each phase is a **preview PR** from a branch off current `main` (or off `b468203` if #111 is not merged yet). Do not start a phase until the previous preview is in good shape, unless Jake says to stack. Run **lint, typecheck, tests, and build** before every push. Do not merge unless Jake says "merge". Squash-merge, pin to the head SHA, no co-author lines, when he does.

Shared acceptance for every phase: no secrets in logs or PRs; no new keys; no toggles; typings compile; fixtures do not hit the network in CI.

### Phase 1 — Source registry, popup/legend foundation, graceful degrade

**Scope:** refactor only, no new state GIS (MA bounds already exist but are unused by fishing). Extend types and routing so later PRs are small.

**Files:** `fishing-gis-types.ts`, new `fishing-source-registry.ts`, `fishing-source-routing.ts`, `route.ts`, `fishing-gis-client.ts`, `fishing.ts` (per-source fetch errors + last-good), `fishing-meta.ts` + `FishingLegend.tsx` (group field, even if only current entries are grouped), new `fishing-popup.ts`, tests for routing + degrade + legend groups. Extend `STATE_VIEW_BOUNDS` with CT, RI, ME, NJ, PA (even before those loaders exist) and add `bboxTouchesState` tests so Backcountry is unaffected for NY/NH/VT/MA.

**Acceptance:** `/api/fishing/ny-dec`, `/vt`, `/nh` still return the same kinds of features for the existing test bboxes. A forced fake failure in one source does not wipe the others in a unit test. Legend still shows every current entry, now grouped. No visual regression Jake would notice except a tidier legend.

**Preview check:** open the Fishing pill, Ausable, Battenkill, White Mountains. Confirm gauges, NY/VT/NH GIS, parking, and popups still work.

### Phase 2 — NY / VT / NH leftovers (no new states)

**Scope:**

- NY: expand `LINE_OUT` / pier / launch `outFields`; map `MGMTCAT`, `HARVESTREG`, `CRREG`, `SCHEDULE`, `STOCKEDSPECIES`, `TOTALTROUT`, `RESTRICTIONS` into `detail` / popup. Do not add hatcheries or hvnrm layer 9.
- VT: put `AccessType`, `RampType`, `Dock`, and present species into `detail`. Do not load atlas 2 in addition to tourism 163. Optional: facilities (15) and Family Friendly Fishing (25) only if they stay visually quiet.
- NH: implement the same-name < 300 m + intra-GRANIT dedupe; fixtures for Gorham Hydroelectric Station (212 m, must collapse), Cocheco River Paddle Launch (86 m, must collapse), Ellacoya Beach vs Boat Access (274 m, must **not** collapse). Optional: NH Freshwater Fishing Guide polygons as `lake_guide` if the fill stays light (skip blank `FISHERY`).

**Files:** `ny-dec-fishing.ts`, `vt-fishing.ts`, `nh-fishing.ts`, `fishing-gis-client.ts` or NH-specific dedupe, parking unchanged, tests, basemap note if the guide is added, popup builder.

**Acceptance:** Gorham no longer shows two "Gorham Hydroelectric Station" dots. NY trout-stream popup shows management category and stocking/regs when the attributes exist. VT access popup shows ramp type. Unit tests cover the three NH cases without network.

**Preview check:** Gorham, NH; a Wild-Quality reach in the Catskills (e.g. around the Beaverkill / Willowemoc); a Battenkill access site. Share-link the preview (Vercel auth).

### Phase 3 — Massachusetts

**Scope:** new source `ma`. CFR lines, OFBA points (map the 14 piers via domain `E`), stocking joined view with planned vs stocked-date labeling. Registry entry, attribution, legend labels without "(NY)"-only wording if not already done. Test bbox Berkshires. Record fixtures.

**Files:** `src/lib/fishing/ma-fishing.ts`, registry, types, note, tests, `fishing-source-routing.test.ts`.

**Acceptance:** `/api/fishing/ma?bbox=-73.05,42.35,-72.55,42.70&zoom=11` returns trout streams (>100 is plausible), some access, some stocking. Empty outside MA. Payload under about 250 KB at z11. Live smoke optional. License/attribution present.

**Preview check:** Fishing pill, zoom the Berkshires / Deerfield or a coastal OFBA pier. Confirm a pier draws as a pier, not a launch.

### Phase 4 — Pennsylvania

**Scope:** new source `pa`. AGOL access (1,125) with pier/ramp mapping (118 piers, 699 ramps). PASDA from **mapservices.pasda.psu.edu only**: Class A, wilderness, 2026 stocked sections, special-reg streams and lakes. Discover PASDA layers by name. Do not use layer 36 (33k). Do not use CountyGuides as primary. Natural reproduction (6,224) and Best Fishing Waters only if Jake answered yes; otherwise skip and note in the PR.

**Files:** `pa-fishing.ts`, registry, tests, fixtures, note.

**Acceptance:** Poconos test bbox at z11 returns access + some Class A / stocked / special-reg. `/api/fishing/pa` empty outside PA. Caps hold. Attribution PFBC / PASDA.

**Preview check:** Poconos or Delaware Water Gap, and optionally Spring Creek / Centre County (`-77.95,40.75,-77.70,40.95`) for Class A density.

### Phase 5 — New Jersey and Connecticut

**Scope:** sources `nj` and `ct`.  
NJ: stocked streams/lakes, Great Fishing Close to Home, saltwater access, public-access filter as in §3.9, schedule tables in popups when they join cleanly. Skip reef deployments.  
CT: combined 117 DEEP launches (use official `LINK`), stocked lakes/streams with dates, FMA lines/polys with a conservative `FISH_TYPE`/`MGMT_AREA` filter if the first paint is too busy, coastal access. Filter stocking sites to `active='Y'` or omit sites if lines/polys suffice.

**Acceptance:** north Jersey bbox shows stocked trout waters; Sandy Hook bbox shows saltwater access. Farmington bbox shows launches and stocked streams. Empty outside those states. No 3,000-dot carpet on the Jersey shore at z9.

**Preview check:** Pequest / Musconetcong; Sandy Hook; Farmington River / Housatonic.

### Phase 6 — Rhode Island and Maine

**Scope:** sources `ri` and `me`.  
RI: access, CRMC shoreline, stocking sites, trout rivers and lakes.  
ME: GeoLibrary launches, Heritage Fish Waters (layer **13**), coastal access (layer **74** of the April 2026 service). No private lake access, no 56k wild-brook habitat, no ifw token host, no stocking GIS.

**Acceptance:** RI nearly-statewide bbox at z11 is small and complete (hundreds, not thousands). Rangeley shows launches + some heritage ponds. Portland-coast bbox shows coastal access. Maine `/api/fishing/me` is empty in Ohio.

**Preview check:** a RI trout river and a coastal access site; Rangeley or Moosehead heritage pond; a part-tide launch on the Maine coast if one is in view.

### Phase 7 — Cross-cutting polish (only after 3–6, and only the items Jake approved)

**Scope (pick from open questions):** NOAA tide stations; optional USGS viewport expansion; seam spot-check on the Delaware and Connecticut River; tighten caps from measured KB; shared smoke script for every source; final legend/note pass.

**Acceptance:** no new keys; tide datagetter uses begin/end dates; USGS expansion does not replace curated gauges; smoke script documents counts for the §7 bboxes.

**Preview check:** a coastal viewport (Cape Ann, Narragansett, Portland, Sandy Hook) if tides were added; a Delaware-border viewport for seams.

### Phase 8 — QA only (no feature work)

Walk the checklist in §7 on the latest preview (or production after Jake merges). Fix only regressions. Do not start Weather, Land, or Slope.

---

## 7. QA checklist

Run on a Vercel preview share link (the site is behind Vercel auth — use `get_access_to_vercel_url` or `web_fetch_vercel_url`, not a raw anonymous curl of `/map`).

**Functional, per source**

- [ ] `/api/fishing/{source}?bbox}&zoom=` 400 without bbox/zoom; 404 unknown source; empty FeatureCollection outside that state
- [ ] Each registered source returns features in its test bbox at zoom 11 (see table)
- [ ] Failed or zero-result source does not clear other states' layers
- [ ] Cache: second identical request is fast; zoom bucket changes data simplification, not cache-key bugs

**Test bboxes (z11 unless noted)**

| Place | Bbox | Expect |
|---|---|---|
| Ausable, NY | `-74.05,44.15,-73.65,44.45` | Trout streams, PFR, parking, launches |
| Catskills, NY | `-75.05,41.85,-74.00,42.25` | More streams, PFR, at least one pier historically |
| Battenkill, VT | `-73.75,42.95,-73.05,43.35` | Access, special-reg, wild trout, streambank |
| White Mountains, NH | `-71.40,44.00,-70.90,44.35` | Access, stocked streams/lakes, kids ponds |
| Gorham, NH | `-71.25,44.35,-71.15,44.45` | **One** Gorham Hydroelectric Station, not two |
| Berkshires, MA | `-73.05,42.35,-72.55,42.70` | CFR lines, some stocking, maybe access |
| Poconos, PA | `-75.30,40.95,-74.90,41.30` | Access + Class A / stocked / special-reg |
| North Jersey | `-75.15,40.70,-74.65,41.15` | Stocked trout waters, Close to Home |
| Sandy Hook, NJ | `-74.20,39.90,-73.90,40.20` | Saltwater access, not a solid dot carpet at z9 |
| Farmington, CT | `-73.20,41.55,-72.70,41.95` | Launches, stocked streams, some FMA |
| Rhode Island | `-71.90,41.30,-71.10,42.05` | Access + trout rivers/lakes |
| Rangeley, ME | `-70.80,44.75,-70.30,45.15` | Launches, heritage ponds |
| Maine coast | `-70.40,43.70,-70.00,43.95` | Coastal access, some launches |

**Visual / UX**

- [ ] Legend grouped, readable on mobile (collapsed), colors match kinds across states
- [ ] Popups: name, kind, useful detail, official link, planning disclaimer
- [ ] Basemap note lists every visible state source
- [ ] Piers look like piers, launches like launches, PFR stays a fill, special-reg stays a dashed line
- [ ] No private Maine access points
- [ ] Border river (Delaware or Connecticut River): both states can appear; no weird merged line

**Performance**

- [ ] z11 payload per source roughly 30–200 KB, none casually over about 250 KB
- [ ] Zooming out does not freeze the map; caps may hide features until zoom-in (acceptable, already true for NY PFR)

**Process**

- [ ] lint, typecheck, tests, build passed before push
- [ ] CI unit tests did not call live GIS
- [ ] No secrets in the PR, logs, or fixtures (no `DATABASE_URL`, tokens, or AirNow keys)

---

## 8. Open questions for Jake

1. **Pennsylvania — include it?** It is the richest trout GIS (Class A, wilderness, 2026 stocked sections, special regs, 1,125 access sites, 118 piers) but it is south of the core NY/VT/NH/MA backcountry area and the densest line work.
2. **PA natural-reproduction streams (6,224 lines)** — add at zoom 11+, or skip and keep Class A + wilderness + stocked + special regs only?
3. **PA / CT "Best Fishing" or "Enhanced Fishing" lists** — include as a light extra, or skip as marketing-ish?
4. **NJ public access** — recommended default is piers + launches + Great Fishing Close to Home + saltwater access, and only show the full 3,476 fishing-allowed dots at high zoom. Or show all fishing-allowed points sooner?
5. **NJ ocean prime fishing areas (654) and 20 reef polygons** — on the Fishing pill or skip?
6. **NOAA tide stations on the Fishing basemap?** Useful on the coast; 702 raw stations are too many, so we would thin them and prefer the 41 Northeast water-temp stations. Tides already exist on the saltwater board.
7. **Expand USGS gauges** in the viewport beyond the 52 curated sites? Recommendation: keep curated pins, optionally add quieter extra flow dots at z10+.
8. **Regulation text in popups** — show the official one-line harvest / catch-and-release text (NY `HARVESTREG` / `CRREG`, PA / CT management text) with "check current regs," or only link out? Errors here have legal risk; the plan defaults to short text + link + planning disclaimer, but Jake should confirm.
9. **NH Freshwater Fishing Guide polygons** (163 coldwater / 276 warmwater / 127 mixed, 596 unlabeled) — add as a quiet fill, only labeled classes, or skip?
10. **VT Family Friendly Fishing (25) and 15 Fish & Wildlife facilities** — add or skip?
11. **MA stocking** — how loudly to label `Planned=Y` vs a real `Stocked_Date_min` so planned drops are not read as already in the water.
12. **Connecticut FMA** — include all management types (bass, trout, etc.) or trout-oriented types only, if `FISH_TYPE` supports a clean filter?
13. After Fishing is finished, **Weather, Land, and Slope still wait for an explicit "go."**

---

## 9. Out of scope

- Toggles, checkboxes, or splitting Fishing into multiple basemap pills
- Merging any PR without Jake's explicit "merge"
- Starting Weather, Land, Slope, Long Trail (needs GMC permission), or Maine BPL (needs a token)
- Any source that needs a key or token, including `gis.maine.gov/arcgis/rest/services/ifw` (verified 499 Token Required)
- Maine private lake-access sampling points
- Maine 56,160-polygon wild brook trout presence / 18,780-polygon brook trout habitat
- PA "natural reproduction with tributaries" (33,338 lines)
- NJ artificial reef deployments (3,828 points)
- VT 2021 stocking, Chittenden-only fishing points
- NH survey-only Brook_Trout points; Saco-only EBTJV project layers; inventing a statewide `ebt='P'` layer
- NY hatchery geocoding, hvnrm trout-status hydrology, "fishing hotspots" that were not found
- Scraping VT/NH stocking HTML, copying full legal regulations as authoritative, fishing "scores," iNaturalist, third-party reports
- Water-temperature interpolation where USGS/NOAA do not measure
- NDBC buoy clutter on the inland map (unless Jake later asks)
- Changing MCP connectors, account settings, or printing secrets
- Dependabot #55, uptime-monitor, the paused "Ask Bannquet" AI work, member pins

---

## 10. Rules to follow (standing)

- Keep everything at **$0**. Preview PRs only.
- **Merge only when Jake explicitly says "merge."** Squash-merge pinned to the head SHA. No co-author lines in the squash message.
- Run **lint, typecheck, tests, and build** before every push.
- Plain language. Keep the retro style.
- Never change MCP connectors or account settings without a go-ahead. Ask before destructive actions.
- Neon production branch is `main`. Never run `db:migrate` on main.
- Never show test-account credentials. Never print `DATABASE_URL`, `VERCEL_TOKEN`, the AirNow key, the Sanity webhook secret, or any other secret.
- Stay out of uptime-monitor. Dependabot #55 stays on hold. The AI "Ask Bannquet" work is paused.
- Verify your own work. The preview sits behind Vercel auth — use share links (`get_access_to_vercel_url`) or `web_fetch_vercel_url`.
- Use Composer 2.5 for cloud agents if that is still the standing instruction when you work. Do not make things up. Do not touch the member pins.
- Tight scope. Prefer ready-made layers. Build reusable map-layer modules.
- **Do not sacrifice accuracy when simplifying shapes.**
- **Do not start a new build (Weather / Land / Slope, or an unlisted fishing extra) until Jake says go.**
- No new toggles. Everything stays in the Fishing basemap layer.
- Do not guess endpoints. If a host moves a PASDA layer id, rediscover by layer name and re-verify with a no-key request.

---

## Appendix A — Current type unions to extend

`FISHING_GIS_SOURCES` and `FISHING_GIS_KINDS` live in `src/lib/fishing/fishing-gis-types.ts`. `STATE_VIEW_BOUNDS` lives in `src/lib/backcountry/state-bbox.ts` and currently has only NY, NH, VT, MA. `SOURCE_RANK` lives in `fishing-gis-client.ts`.

## Appendix B — Smoke-script sketch

A future `scripts/fishing-live-smoke.ts` should, for each registry source and the matching test bbox above, `GET` the local or preview `/api/fishing/{source}?bbox=&zoom=11`, print `{ source, bytes, counts, degraded }`, and exit non-zero if a source that is supposed to have data returns 0 features or more than about 250 KB. Gate with `FISHING_LIVE_TEST=1`. Do not add this to default CI.

## Appendix C — Research timestamp and method

All counts and field lists in §3 were collected on 30 Nov 2026 with no API key, `User-Agent: Bannquet (admin@bannquet.com)`, ArcGIS `?f=json` metadata, `returnCountOnly=true`, `resultRecordCount` pagination probes, and two-feature attribute samples. NOAA catalogs and a dated datagetter call for Boston were also live. The bannquet code was read from git SHA `b468203f61a8a55fdff5f2f368d676669665541f` (PR #111 including merged #112).

## Appendix D — Could not verify / not found

These were checked live and should not be treated as available or guessed back in:

- NY hatchery GIS layer: not on `gisservices.dec.ny.gov` `dil/*` or `opsrec`. Official list is an HTML page only.
- NY "fishing hotspots" GIS: not found.
- NY Great Lakes / Finger Lakes tributary fishing GIS: not found; DEC says those regulation sections are outside the trout-stream map.
- Statewide NH `ebt='P'` wild brook trout reaches: not found. `Brook_Trout` is survey points; `Saco_ebtjv_Watershed_view` is Saco-only; `wshd_streams` had 0 features in the White Mountains test bbox.
- Standalone `Maine_Heritage_Fish_Waters` FeatureServer: Invalid URL. Use Maine Stream Habitat Viewer **layer 13**.
- `services6.../Heritage_Waters/FeatureServer/0`: Invalid URL.
- `maps.pasda.psu.edu/.../PAFishBoat/MapServer`: service not started (500). Use `mapservices.pasda.psu.edu`.
- `gis.maine.gov/arcgis/rest/services/ifw`: Token Required (499).
- NOAA datagetter without `begin_date`/`end_date`: HTTP 400. With dates, it works.
- CT `Fishing_Areas` and `Enhanced_Fishing_1` returned 0 in the Farmington bbox because their extents sit in southern CT / the Sound — they are real layers, just not in that test view.
- I did not re-count every USGS flow gauge per state live on 30 Nov 2026 (the Oct 2026 research and the 52 curated sites are the baseline).
- I did not legally review click-through licenses beyond each service's `copyrightText` and known MassGIS/PASDA/state open-data practice. Attribute everything; stop and ask if a host later forbids cached extracts.
- Viewport payload KB for the new states was not measured against a running preview (no build in this research pass). Phase acceptance requires measuring it.


### Phase 0 completeness sweep (1 Dec 2026)

Method: listed every service on each state's public GIS host (and the state agency's ArcGIS Online org), kept names that mention fish, hatch, stock, trout, boat, launch, advisory, species and similar, then probed the promising layers for counts, fields and last-edit dates. No keys. A name search can miss a layer with an odd name, so "not found" means "not found by that search", not "does not exist".

Hosts searched: MA `arcgisserver.digital.mass.gov/arcgisserver/rest/services` and orgs `services1.arcgis.com/hGdibHYSPO59RG1h`, `/7iJyYTjCtKsZS1LR`; CT org `/FjPcSmEFuDYlIdKC`; RI `risegis.ri.gov/hosting/rest/services/ridem`; NJ `mapsdep.nj.gov/arcgis/rest/services` (all folders); ME org `/RbMX0mRVOFNTdLzd`; PA `mapservices.pasda.psu.edu/server/rest/services/pasda` and org `services8.arcgis.com/qnunbWxvlJsj1oVm`.

Across all six states: **no free official GIS layer for water temperature or ice-out was found.** Water temperature stays with USGS and NOAA (sections 4.1 and 4.3).

| State | Found, new since the plan (built in this PR: only if marked) | Not found |
|---|---|---|
| MA | `Stocking_Waterbodies_(Joined_View)` layer 1 plus its stats table, which MassWildlife's own map describes as "already stocked" (dated) versus "not yet stocked" (**built in Phase 3**). `Boat_Ramp_Points_for_MA` (172, CZM, has a FISHING flag) and `MA_Coastal_BoatRamps` (152, DMF): coastal ramps, overlap OFBA, not built. `gofishaccess_view` (1,196 points, edited 2026-11-02): GoFish MA access, not built because OFBA is the named official layer and the overlap is unchecked. `Pond_Maps_with_Bathymetry` (200 points with official pond-map links). `DWSP_Fishing_Opportunities_Public_View` (32 reservoir points with permit and boat rules), `Quabbin_Fishing_Areas` (3). `Fishing_Sites_Public_View` (472, last edited 2019), `MAstockstreams` (436 polygons, 2022) and `TroutStockingLayer` (624, 2024): older and undated, skipped. `State_Fishing_Restrictions` is a commercial right-whale layer, skipped. `Gofishsites` says "INTERNAL USE ONLY", not used | Hatcheries, fish consumption advisories, species lists as GIS |
| CT | `SpeciesListForDensityMapApp_view` (263 lakes, species and a `Special_Regulations` field, edited 2024-04). `Lake_Bathymetry_Contours` (7,495 lines, too heavy). `AtlanticSalmon` (3 stocked stream sections). `RecreationalFishingActivity` (314 polygons, 2019, unclear). `DEEP_Fisheries_Stream_Survey_Points` (977 survey sites, science, skip) | Hatcheries, fish consumption advisories |
| RI | Nothing new for fishing. `Marine_Fisheries_Map_Layers` and `Essential_Anadromous_Fish_Habitat` are habitat and management layers, not access or stocking. `Freshwater_Aquatic_Invasive` is invasive species | Hatcheries, advisories, special regulations, species lists |
| NJ | **`Features/Environmental_mon` layer 1 "Fish Consumption Advisories"** (253 points, `WATERBODYNAME`, `DOCLINK` official page, copyright NJDEP). `Features/Environmental_mon_water` layer 16 Fish Index of Biotic Integrity and 35 Lake Monitoring Sites (science, skip). Trout aquatic life use assessments (water quality, skip). NJ license agents (skip) | Hatcheries, special regulations, water temp |
| ME | **`PFAS_Do_Not_Eat_Advisory_Area`** (4 polygons, edited 2025-11-06): official "do not eat" fish areas, candidate for Phase 6. `MDIFW_SpecialConcernFishes` (239, conservation status, not fishing, skip). `MaineDMR_Sea_Run_Fisheries_Alewife_Habitat` (416, habitat, skip as already decided) | Hatcheries, stocking GIS, ice-out |
| PA | PASDA `PAFishBoat` also has: Hatcheries 201708 (13, layer 24), Water Trails 202603 (17), Boating Special Regulation Streams/Lakes (7, 6), Cooperative Nurseries (10), Area Fisheries Management Areas (4), Fisheries All Sections 202608 (37), Erie Tributaries Open Fishing (33, 34), Stocked Trout Waterbodies 202608 (1, 2). Layer ids are dated, so find them by name | Fish consumption advisories as GIS, species lists |

Decision rule from Jake applied: only layers on the same official host that use the same ArcGIS query code are candidates for later phases. Everything marked "skip" above stays off the map.
