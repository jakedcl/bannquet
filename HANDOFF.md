# Handoff: mountain weather "data hub" (2026-12-01)

Read `AGENTS.md` first (workflow, checks, "never merge"), then this file, then `docs/internal/summit-data-plan.md` section 0 (the plan board).

## What Bannquet's weather section is
A data hub for Northeast mountain weather. The owner (Jake) set these rules; do not break them:
- Name every reading for the **physical station**. Never attach a distant valley or airport reading to a mountain; say "nearest weather station" plainly, with distance and how much higher or lower.
- **Never infer, estimate or calculate.** Unit conversions only. A feels-like is shown only if a station reports it. (Open: the forecast header says "expect about 6° colder", which is calculated: audit it.)
- Label measured vs manual (observers) vs modeled. Modeled sources (MtnPowder, Tomorrow.io, OpenSnow) are **not used**.
- Everything is its own object with relational links (stations, webcams, places). Nothing "made by us". No duplicate data: one feed per measurement per station (a test enforces it for road stations).
- NWS and IEM are **relays**; the real operator (VTrans, NHDOT, the observer) is the source. Show the operator, with "via ..." as the route.
- Keep it simple. Jake does not want extra complexity.

## What exists (all merged to main)
- **Stations** (`/weather/stations`, `/weather/stations/<id>`): 251 stations from NWS, MW Mesonet, NY Mesonet, UAlbany, resorts (Saddleback, Mad River Glen, Killington), 44 NWS cooperative observers, and ~110 state road stations. The table has 23 columns; columns that are empty for the stations shown hide.
- **Stations** (`/weather/stations`): live extremes panel plus the full station table (old `/weather/extremes` redirects here).
- **Live tab** on every place page (was Measured): picks stations by distance and elevation. Rules and examples: `docs/internal/live-tab.md`; review report: `docs/internal/live-tab-report.md`.
- **Road stations** from New England Compass (VT, NH, ME): `docs/internal/road-stations.md`.
- **Station locations** for every station: `config/mountain-weather/station-locations.json` (generated) and `station-locations-hand.json` (owner-placed pins, flagged approximate).
- Other docs: `docs/internal/station-pages-plan.md`, `summit-sources-research.md` (what each source offers and what was ruled out), `stations-decisions.md`.

## How to work here
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` before every push. New test files must be added to the `test` script in `package.json` (merging main often conflicts on that one long line: keep both sides' files).
- Scripts that rebuild saved config **need internet**: `scripts/mountain-weather/build-station-locations.ts` and `build-road-stations.ts` (USGS elevation lookups are slow, about 10 s each, run eight at a time). `report-place-stations.ts` is offline. If your environment has no outbound network, the saved config files in the repo are enough; do not regenerate them.
- Weather pages must work with no API keys and cost $0.

## Next asks, in order
1. **Webcams.** New `/weather/webcams` index and `/weather/webcams/<id>` pages. A webcam is its own object (a config file, like the station locations), linked to the station(s) and place(s) it belongs to, and shown on the place's Live tab and the station page ("Cameras at this station"). Link by default; embed only where the source allows it. Move the Whiteface summit timelapse (today a block on the Live tab for Whiteface, Marcy, Algonquin and Colden; reader `readers/asrc-whiteface-timelapse.ts`) into it. Remove the two Sugarbush "Camera" stations from the station list (`cameras` in `config/mountain-weather/stations.json`; their pins are in `station-locations-hand.json`). Start with an inventory of what exists (NYS Mesonet camera viewer, Mount Washington Observatory, UAlbany, resort cams, NWS office cams, NPS, state 511) and check each source's terms.
2. **Small fixes:** a bad station id returns a real 404 (it returns 200 now; `src/app/weather/stations/[id]/page.tsx`); rename the `conditions-*` files and `StationSource` to match Stations/Extremes; forecast feels-like from the NWS `apparentTemperature` instead of calculating it (`src/lib/feels-like.ts`; audit its "live banner" comment so no forecast number reads as live); audit "expect about 6° colder"; a credits page for the sources.
3. **Snow tab rebuild**, like the Live tab. Observers (once-a-day snow and precipitation) belong there; the Live tab shows an observer line only when relevant.

## Not in the repo / waiting on Jake
- **Resort stations** (Jay, Smugglers', Burke, Gore, Whiteface Ski, Loon, Stowe, Okemo): the sandbox could not test those pages. Jake offered to open each conditions page in Chrome, then DevTools, Network, Fetch/XHR, reload, and send "Copy as cURL" for the request with temperature and wind. Vail resorts (OpenSnow) and Sugarloaf/Sunday River (Tomorrow.io) are modeled: out.
- **Permission emails** (Observatory, NY Mesonet, UAlbany, Saddleback and Killington said fine for non-commercial use): Jake has them; they are not saved in the repo yet. Compass (VTrans, NHDOT, MaineDOT) has **not been asked**.
- **New York road stations:** neither Compass nor IEM has usable ones. Candidates: the 511NY developer feed (needs a free key from Jake), NYS Thruway, NYSDOT.
- Parked by Jake: Massachusetts, a map layer for stations and webcams, history graphs, Whiteface summit (feed down; nothing to do), Cadillac (no source), ticker and phone layout, watching the observers this winter.

## Gotchas learned
- Never use a token found in a resort's page scripts (MtnPowder): the project does not use embedded tokens.
- Compass timestamps are written with a wrong offset; use `resolveCompassTimestamp`. Compass wind is **tenths of m/s** (verified against IEM).
- NWS elevation for some stations is wrong (Greenville, NY 234 ft vs USGS 746 ft); the location script drops a feed elevation more than 300 ft off the vetted one.
- The dev server rewrites `config/mountain-weather/nws-zone-geometry-cache.json`; do not commit that change.
