# Handoff: mountain weather "data hub" (updated 2026-12-07)

Read `AGENTS.md` first (workflow, checks, "never merge"), then this file, then `docs/internal/summit-data-plan.md` section 0 (the plan board).

## What Bannquet's weather section is
A data hub for Northeast mountain weather. The owner (Jake) set these rules; do not break them:
- Name every reading for the **physical station**. Never attach a distant valley or airport reading to a mountain; say "nearest weather station" plainly, with distance and how much higher or lower.
- **Never infer, estimate or calculate** in weather. Unit conversions only. A feels-like is shown only if a station reports it. (The old "expect about 6° colder" forecast line is gone, #127.)
- **Fishing is the one exception:** it may show a value worked out from measured or official data (flow trend, flow vs the daily median, tide curve between NOAA predictions, sun, moon and solunar times), but only labelled **Calculated** or **Estimated** with the method named. See `docs/fishing-data-provenance.md`.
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

## Shipped since the first version of this file
Webcams (`/weather/webcams`, place Live tab, "Cameras at this station"; `docs/internal/webcams.md`), the real 404 for unknown stations, feels-like only when NWS reports it, the Snow tab rebuild, the sources and credits page, and per-field station times with one cutoff table. See `docs/internal/roadmap.md` for the full list.

## Next asks
The roadmap (`docs/internal/roadmap.md`, "Next") is the source of truth. Weather-specific leftovers: the station data follow-ups listed there, and webcam gaps (more sources from `docs/internal/webcams.md`, resort cams once Jake sends the requests below).

## Decided: not planned
- **Resort stations** (Jay, Smugglers', Burke, Gore, Whiteface Ski, Loon, Stowe, Okemo): no usable feed was found; dropped. Vail resorts (OpenSnow) and Sugarloaf/Sunday River (Tomorrow.io) are modeled: out.
- **New York road stations:** not planned. Neither Compass nor IEM has usable ones and Jake will not get a 511NY key.
- Parked by Jake: Massachusetts, history graphs, Whiteface summit (feed down; nothing to do), Cadillac (no source), ticker and phone layout, watching the observers this winter.

## Gotchas learned
- Never use a token found in a resort's page scripts (MtnPowder): the project does not use embedded tokens.
- Compass timestamps are written with a wrong offset; use `resolveCompassTimestamp`. Compass wind is **tenths of m/s** (verified against IEM).
- NWS elevation for some stations is wrong (Greenville, NY 234 ft vs USGS 746 ft); the location script drops a feed elevation more than 300 ft off the vetted one.
- The dev server rewrites `config/mountain-weather/nws-zone-geometry-cache.json`; do not commit that change.
