# Fishing Phase 8 QA report (1 Dec 2026)

Branch: `lurk/fishing-phase-8-qa-03bf` (off `main` @ `ccee088` after Phases 1–7).

## What we checked

- **API (§7 functional):** All GIS sources (`ny-dec`, `vt`, `nh`, `ma`, `pa`, `ct`, `nj`, `ri`, `me`, `coops`, `usgs-extra`) against the plan test bboxes at z9–11 via local production server. Verified 404 unknown source, 400 missing bbox/zoom, empty collections outside state (e.g. `/api/fishing/me` in Ohio).
- **Payload budget:** z11 JSON bodies measured; all states under ~250 KB after fixes except RI (see fixes).
- **Border seams:** Delaware River (`-75.05,40.75,-74.75,41.05`) returns PA+NJ data, no NY leak; Long Island Sound NY vs CT; NH/ME border loads both sides without cross-state API requests where boxes say no.
- **Gorham NH:** Single Gorham Hydroelectric naming (dedupe unit + live bbox).
- **Cross-cutting:** NOAA tides at Sandy Hook / Narragansett / Cape Ann; USGS extra flow at z10+.
- **Tests:** Full `npm test` with `FISHING_LIVE_TEST=1` (live GIS smoke against agency hosts).
- **Coastal rendering (Jake):** Tide stations and other fishing point markers must sit above OSM water/shoreline/hybrid overlays and depth rasters (Barnegat/Lavallette area).
- **Process:** `lint`, `typecheck`, `test`, `build` before push. No keys, no toggles, no `db:migrate`.

## Passed

- All nine state loaders return expected kinds in test bboxes; advisory markers (NJ consumption, ME PFAS) use distinct ring styling and popup wording vs fishing spots.
- Popups show kind, detail, `Source:` line when `sourceNote` is set, official link, planning disclaimer.
- Legend grouped per `fishing-meta` (conditions / access / trout / stocking / saltwater).
- Sandy Hook z9 NJ: saltwater access without dot carpet; coops tide cap reasonable.
- Routing tests: neighbors do not request each other's data; `coops`/`usgs-extra` only on coastal/inland rules.

## Fixed in this PR

1. **RI statewide payload regression:** `/api/fishing/ri` at z11 exceeded 250 KB because the API passes zoom bucket 10 while nearly statewide views still loaded duplicate stocking point pins. Loader now drops stocking points in wide views at bucket ≥10 and applies heavier simplification so bucket-10 API calls stay under budget.
2. **Coastal marker overlay order:** New `restackFishingMarkersAboveBasemapDecor` keeps all `bannquet-fishing-*` markers (tide stations, coastal access, reefs, advisories, flow dots, etc.) above OpenFreeMap water fills, hybrid OSM shoreline/labels, and depth chart layers; routes and member pins unchanged.
3. **Mobile legend clip:** Collapsible legend on narrow screens now caps height and scrolls so Conditions / Access groups are reachable.
4. **Popup vs attribution:** Fishing GIS popups (`bnqt-popup`) get map-level z-index above the on-map credit; the long Fishing basemap note stays in the layers menu on mobile (hidden top-left duplicate).

## Open / parked

- **Visual QA on production:** Map UI walk (mobile legend/popups, Barnegat coastal overlay check) needs a Vercel share link or logged-in bannquet.com pass; API and unit coverage above are complete on local prod server.
- **`scripts/fishing-live-smoke.ts`:** Still optional per plan; manual node smoke script used instead for this phase.
- **Peak finder live test** (`front ridges`): intermittently fails `fetch failed` (terrain tiles); unrelated to fishing, not changed here.

## NH Freshwater dashboard (Dec 2026)

NH `state=nh` tabs load statewide GIS via `src/lib/fishing/nh-waters.ts` (lake guide labeled classes only, deduped FG+GRANIT access, stocking streams/lakes/kids ponds). Not copied: blank `FISHERY` guide polygons (596), Brook_Trout survey points, Saco/wshd layers, stocking **dates** (service has season text only). Lake rows omit `COUNTY`, `DIRECTNS`, `BATHYMAP`, and `CONTACT` because requesting those fields makes the ArcGIS layer return zero features.

## Next

- **Jake:** Review draft PR preview at a coastal NJ viewport (Barnegat Light) for tide dot clarity; merge when satisfied.
- **No agent:** Do not start Weather, Land, or Slope.

## Dashboard phase (RI)

- **RI freshwater (`state=ri`):** statewide `ri-waters-dem.ts` read of RI DEM Outdoor Recreation Map v4 (layers 1–5), same fields and ids as the fishing map loader. Coastal access appears under All only (`coastal_access` type). Not on map: Salt Water Beach (layer 13), license vendors (layer 0). No stocking dates in GIS (only `STK20` class / `Trout` / `Trout_Stk`). No special-regulation layer on this service.