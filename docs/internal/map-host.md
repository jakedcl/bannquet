# How the maps are built: one map, four screens

All four maps (`/map/community`, `/map/weather`, `/map/fishing`, `/map/backcountry`) are drawn on **one MapLibre map** that stays alive while you move between them. Switching maps swaps layers and side panels, not the map, so the camera, the Topo / Satellite / Hybrid look and 3D carry over and there is no reload.

**Shared map scene:** `src/lib/maps/map-scene/` holds reusable mark colors, deep links (`layers=` on `/map`), static preview marks, and embedded basemap helpers. `PageMapPreview` is a still stitched topo picture (never draggable) that draws the same colored pin dots and route lines as the live map, as far as static data allows. `EmbeddedMapShell` is the small live host for pickers (`ShoreMap`, etc.) using `loadEmbeddedBasemap` and `mountScenePointLayer`.

`GroupMap`, `RouteDetailMap`, and Peak Finder pickers (`SpotPicker`, `OfflineAreaPicker`) still own interaction-specific behavior; route replay stays on `RouteDetailMap`.

## Pieces

| Piece | Where | Job |
| --- | --- | --- |
| Host layout | `src/app/map/(host)/layout.tsx` | Server layout for the route group; wraps every map page in the full-bleed frame and `MapHostShell`. |
| Host provider | `src/components/map/host/MapHostProvider.tsx` | Owns the one map: creates it, loads the basemap style, applies Topo / Satellite / Hybrid (`applyBasemapOnMap`), 3D terrain, the credit line, tilt gestures, and `ready` / `failed`. Destroys the map only when the whole group unmounts. |
| `useMapHost()` | same file | What a screen reads: `map`, `ready`, `failed`, `baseMode`, `setBaseMode`, `lookEpoch`, `threeD`, `setThreeD`, `setCredit(basemap, extra?)`, `frameView(view)`, `mountCanvas`. |
| `HostedMap` | `host/HostedMap.tsx` | The slot a screen puts in `MapOverlayLayout`'s `map` area; the host's canvas is moved into it. |
| Screens | `host/BackcountryScreen.tsx`, `FishingScreen.tsx`, `WeatherScreen.tsx`, `CommunityScreen.tsx` | Everything the map's user sees around the map (search, legend, layers panel, sheet, notices) and the calls that add and remove the map's layers. |
| Layer modules | `src/lib/maps/layers/*.ts` (`backcountry`, `fishing`, `weather-map-layers`, `community-layers`) | Pure map code: add sources and layers, set data, return the function that removes them. No React. |
| `CommunityLayers` | `host/CommunityLayers.tsx` | Community's taps, piles, selection highlight, photo markers and photo card (heavy enough to be its own component). |

Marker layers: the host adds two empty layers, `host-overlay-floor` and `host-overlay-top`. Satellite and Hybrid imagery is placed under the floor and a screen's layers go under the top (`exploreMemberOverlayBeforeId`), so imagery can never cover a map's own layers.

## What a screen must do

1. Read the host (`useMapHost()`), put `<HostedMap />` in the `map` slot of `MapOverlayLayout`, and put every other overlay in its slot (see AGENTS.md, "Map overlay slots").
2. Call `setCredit(...)` for its credit line and `frameView(viewFromLink)` once the map exists. A view in the link wins; otherwise the first map shows the Northeast and later maps keep where the map already is.
3. When `ready` is true, add its layers; return a cleanup that removes **every** source, layer, event handler, marker and popup it added. (Effects run in the order written, so mount before filling data.)
4. Not fetch its data until it is the open screen, and keep reads bounded and cached (Neon transfer cap, 2 MB cache entry limit; see AGENTS.md).
5. Not limit panning (no map has a pan limit) and not create its own `MlMap`.

## Adding a fifth map

1. Add its entry to `MAP_TYPES` in `src/lib/maps/map-types.ts` and its legend rows in `src/lib/maps/<name>-map-legend.ts`.
2. Write `src/lib/maps/layers/<name>.ts`: `mount…(map)` that adds layers (before `exploreMemberOverlayBeforeId(map)`) and returns a remover; keep paint colors there (`check:ui` forbids raw colors in components).
3. Write `src/components/map/host/<Name>Screen.tsx` following `BackcountryScreen` (the smallest example) and add it to the file list in `src/lib/maps/overlay-layout.test.ts`.
4. Add `src/app/map/(host)/<name>/page.tsx` that renders the screen. Add the map to the hub, header menu and `/api/search` the same way the existing four are.
5. Check: A to B to A leaves no layers, sources or handlers behind; one tap of each kind works; desktop and phone, all three looks; no page errors.

## Known follow-ups

- Zoom thresholds and their "Zoom in…" notices are defined per map (`*-meta.ts`) and written out in each screen; a shared definition would remove the repetition.
- Each map still loads its own data when opened (Community waits for its data before drawing).
