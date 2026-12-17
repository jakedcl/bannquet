# Handoff: one map system (the big map project)

> **Historical.** This is the plan the one-map-system work followed. It is all shipped, and since Dec 14 all four maps also share one MapLibre map: see [map-host.md](map-host.md) for how the maps are built now. The "Where things are now" list below is from the time of writing and names files that no longer exist.

**Status (2026-12-03):** Steps 1–6 shipped on branches #197–#203 plus step-6 hub PR. All six steps are in code; merge step 6 when reviewed. Update this status line and `docs/internal/roadmap.md` when step 6 lands on `main`.

Repo jakedcl/bannquet. Start from latest `main` (header dropdowns #194 are merged). Read first: `AGENTS.md`, `docs/internal/roadmap.md` (item 3 "One map system" is the plan, approved by Jake), `docs/internal/ui-system.md`. Ignore `HANDOFF.md` (stale). Check for the newest handoff comment on the open PR for your branch.

One draft PR per step below, in order, each on its own branch from latest main. Nobody else is editing the map files; you own them. Do not touch station-data files (`src/lib/weather-extremes*`, `station-*`, `nrcs-scan*`, `not-reporting*`, `measured-conditions*`, `fetch-source*`).

## What Jake wants (his words, tidied)
- `/map` is the hub with four buttons: community, weather, fishing, backcountry (`/map/community`, `/map/weather`, `/map/fishing`, `/map/backcountry`). Same four in the header Maps dropdown (already built from `MAP_TYPES`) and the hamburger.
- There is NO way to change maps from inside a map. Only: the header/hamburger dropdown, a link, or the `/map` hub.
- The Layers button holds only the base mode: Topo / Satellite / Hybrid. The 3D toggle stays beside it. Remove the map switchers (fishing/backcountry as "basemap" options) from Layers.
- Jake hates the current legend ("it isn't even a legend"). Replace it with a real legend at the BOTTOM-LEFT of every map: one row per pin or line style, a checkbox on the LEFT of each row, then a swatch that looks exactly like the real pin/line on the map, then the name (count where useful). Nice design, token colors only.

## Decisions already made (defaults Jake accepted)
- Phone: the legend is a small "Legend" chip that opens upward as a scrollable card. Desktop can be open by default.
- Keep group headers for fishing and backcountry (dozens of rows).
- Weather map: raster layers (radar, snow, satellite) get a gradient swatch row instead of a pin. Radar time/animation controls go next to the legend or timeline, not in Layers.
- Source and license notes (currently in the Layers footer: `FishingBasemapNote.tsx`, `BackcountryBasemapNote.tsx`) move to an "i" button on the legend.
- Checked legend rows are remembered per map (localStorage, wrapped in try/catch; page must work without it).
- Unified `/map` uses the header command palette (`⌘K`) and the compact **Search map…** control on the canvas; no left sidebar search index.
- Old links keep working: `/map?...` and `?basemap=fishing`-style links redirect to the right `/map/<type>` (`src/lib/maps/legacy-redirects.ts`, redirects in `next.config.ts`). Add tests.

## Where things are now
- `src/lib/maps/map-types.ts`: `MAP_TYPES`, `MAP_MENU_LINKS`, `mapTypeForPath`.
- `src/app/map/page.tsx`: the hub (four map buttons + global `MapHubFind`).
- `src/components/map/MapOverlayLayout.tsx` + `src/app/styles/map-overlay.css`: the shared overlay slots every map draws into (notices, controls, Layers panel, legend, dock, sheet). All positioning and z-index live there; see AGENTS.md (Map overlay slots).
- `src/components/map/MapLayersPanel.tsx`: `MapLayersButton` (controls slot) and `MapLayersPanelCard` (base mode row plus legend toggle chips). Controls column order: `MapZoomControls`, `MapThreeDButton`, `MapLayersButton` (no reset-north button).
- `src/lib/maps/layers-panel.ts`: `flatLegendSection`, `groupedLegendSections`, `weatherLegendPanelSections`.
- `MapExplorer.tsx` is the community explorer, and its `basemap` state also takes 'fishing' and 'backcountry' (this is the "map switcher" to remove). `WeatherMapExplorer.tsx` is separate.
- Legend modules: `src/lib/maps/layers/*` (`FishingLegend.tsx`, `BackcountryLegend.tsx`, `*-legend-controls.ts`). Shared base mode storage: `src/lib/maps/map-base-mode.ts` (`bannquet:map-base-mode`, migrates `bannquet:weather-map-basemap`).

## Steps (one PR each)
1. **Shared legend component** (`src/components/map/MapLegend.tsx` or similar): takes rows `{id, label, swatch, count?, checked, group?}`, handles collapsed phone chip, groups, "i" notes slot, per-map persistence. Unit tests for row/persistence logic. Not wired yet, or wired to community only if easy.
2. **Community map**: Layers becomes Topo/Satellite/Hybrid + 3D; remove fishing/backcountry from the community explorer's basemap state; new legend with real pin swatches.
3. **Fishing map**: separate map page using the shared legend; its own default base; license note on the "i".
4. **Backcountry map**: same.
5. **Weather map**: legend with raster gradient rows plus pins; move radar controls out of Layers.
6. **Hub + redirects**: `/map` hub polish (4 buttons, Find box), legacy `?basemap=` redirects with tests, update `AGENTS.md` map-layers line and the roadmap (move item 3 to Done).
Steps 3 to 5 can be reordered if convenient. If a step turns out too big, split it and say so in the PR.

## Rules (from AGENTS.md)
- Colors from tokens only; `npm run check:ui` must pass. Use hub components. Map tiles stay free (OpenFreeMap, USGS, AWS Terrarium); no paid map APIs, no new keys. No new product toggles beyond map layer toggles by legend group.
- No leaderboards or member comparisons. Route privacy: any query sending route geometry to a page must use `routeCutSql`/`shownLineSql` in `src/lib/route-privacy-sql.ts`.
- Longitude naming: app/map-facing types use `lng`; raw JSON and GeoJSON stay `lon` / `[lon, lat]`.
- No database changes; never run `db:migrate`. Add new test files to the `npm test` script (keep both sides on `package.json` conflicts). Live-network tests go in `*.live.test.ts` and run via `npm run test:live`; `npm test` must make no network calls.
- No co-author lines. Never merge; draft PRs only.
- Before every push: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- Screenshot each map at 390px and 1280px with Playwright (`docs/internal/ui-system.md`); check the legend does not cover the attribution or the zoom and Layers controls, and that touch targets are at least 44px.
- End each PR with a comment: **Done**, **Checked** (Vercel preview share link), **Open**, **Next** (Who and Ask). If blocked or the plan is wrong, comment and stop.
