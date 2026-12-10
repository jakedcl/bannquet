# Bannquet roadmap

The one place for what is done, in progress, next and later. Any session or agent should read this after `AGENTS.md`. Update it in the same PR as the work. Last updated 2026-12-10 (site structure plan, phase 1).

## Decisions Jake has made (do not re-ask)
- **One home dashboard.** Home (`/`) holds the live panels: Live across the Northeast, Summit forecast, Fishing, a Maps picker, and Recent photos (about five panels, compact). Same look for everyone; nearly all data is public (only `/settings`, `/account`, `/admin`, `/upload` need sign-in).
- **Section pages become menus.** `/weather`, `/map`, `/community`, `/fishing` each become a list of rows with subtitles linking to everything in that section, the way `/weather` already does. No live panels on them.
- **Saltwater revamp (preview PR).** `/fishing/saltwater` is a Fishing spots table plus a collapsed All tide stations table. Spot and station pages label every value Measured, Predicted, Forecast, Curated or Calculated, with the source station and miles (15-mile cutoff). `/fishing` drops River flows, Stocking and the state chips. Curated regs past NY, DB tables and live numbers on the landing are not done.
- **Fishing split.** `/fishing` becomes a menu. The freshwater and saltwater tables get their own pages (`/fishing/freshwater`, `/fishing/saltwater`). Old links must redirect.
- **Community on home is photos only.** No posts, pins or routes on home.
- **State pages stay** (they feel professional), even if little links to them.
- **Sources** live only at `/sources` (tabs for weather, fishing, maps, Peak Finder), reached from the menu and footer. No "Sources" buttons inside other pages. Each page's own "Sources for this page" list stays.
- **Free tier only.** Neon is on the free plan and December compute is near the 100 CU-hour cap. Keep database reads off hot paths, cache public reads, no frequent writes. No new API keys. See `docs/environments.md`.
- **Data honesty** (HANDOFF.md): name the physical station, never infer or calculate, label measured vs manual vs forecast, show each reading's age.
- No leaderboards or comparisons between members. Fishing may label values Calculated or Estimated; weather never calculates.
- **Radar stays on one page (Jake, 2026-12-10).** All radar maps live together on `/weather/radar`, each labelled; any link elsewhere names the map it opens.
- **One Now tab on place pages (Jake, 2026-12-10):** Live and Snow merge into one Now tab, as long as nothing they show is left out and it stays neat. Built after the station kinds (phase 7 of the site structure plan).
- **Tom's Sanity sync stays.** His older site is still live, so the webhook pipeline (`/api/sync/sanity`, `src/lib/tomvanz-sync/`) keeps running. Do not remove it (Jake, 2026-12-08).

## Done
- **Fishing basemap finish plan (Phases 1 to 8).** All nine state loaders, NOAA tides, extra USGS flow dots, QA report. See `docs/fishing/FISHING-FINISH-PLAN.md` (status line at the top) and `QA-REPORT.md`.
- **Community is a section menu** like Weather, Maps and Fishing: rows with subtitles, no live panels, no database reads (the page only checks who is signed in for the profile button). Removed the old board and its three loaders.
- **"No live station here."** A place with no station on it and none within 15 mi says so on its Live tab and points to the Forecast tab (`nearestMaxMiles` in `place-stations.ts`; `live-tab.md`).
- **Webcams.** `/weather/webcams` and `/weather/webcams/<id>` from `config/mountain-weather/webcams.json`; place Live tab webcams (commit 6998d0e) and a station-page camera panel with live stills (titled "Camera" only for a Mesonet site camera at that station, otherwise "Nearby cameras"); Whiteface timelapse is a webcam reader; the two Sugarbush "Camera" stations are gone from the station list. Inventory and terms: `docs/internal/webcams.md`. Credits are on `/sources?tab=weather`.
- **Platform P0 (#211, #212).** Versioned migrations with a Neon branch per PR; Sentry (off until env vars are set), structured upstream-failure logs, `GET /api/health`, and the uptime workflow. See `docs/monitoring.md`.
- **Fishing split.** `/fishing` is a section menu (#196); `/fishing/freshwater`, `/fishing/saltwater` and `/fishing/guides` are their own pages with the old links redirecting; saltwater revamp (#213).
- **Stations table** opens unfolded with the search box expanded (#198).
- **Neon transfer cuts (#221):** item-page maps, community feed and pin/route lists are bounded and cached.
- Dependabot #146 and #148 merged; #55 closed.
- **Floating map preview on location pages (first wave, #210).** A static topo thumbnail (or a phone chip) is fixed at the bottom-left of peak, station, photo, pin, route, fishing-gauge, and saltwater pages. Tap opens the matching full map at that place. Shared `PageMapPreview` uses the overlay `preview` slot / `.page-map-preview`. Later: places, webcams, state/section pages, avalanche-via-place, and posts with a located attachment.

- Home: Find button removed, recent photos strip (12, cached 10 min), crew panel removed (#179, #186).
- New Live across the Northeast panel: 2x2 grid, real same-station extras (#180).
- `/sources` with tabs; fishing sources moved there; in-page Sources links removed (#179, #183).
- `/weather/radar` rename; Places List/Map toggle with small pins (#179).
- Stations: each not-reporting station says why (#184); last good reading is stored per station and shown, labelled old, when a source does not answer (#185, table `station_latest_readings`, applied on Neon `main` and `preview`).
- Chat polling backs off when quiet; home photos cached (#186).
- Home: Summit forecast and Fishing panels in the Live-panel style (NWS period as written, USGS rivers with age); Radar subtitle on `/weather` (#187).
- Real 404 for unknown station ids (proxy check, because the weather loading screen streams first); feels-like only when NWS reports it (#188). The conditions-* renames and the "expect about N° colder" removal were already done on main (#127).
- Place Snow tab rebuilt: measured first (sensors and observers, one row per station), then forecasts, then links (#190).
- NOHRSC snow table read directly from its 6-hourly file (the old failure was a 12 s timeout on the reports page, not a parser bug); source requests capped at 8 at once for the whole load, 4 per source (#191).
- Header section dropdowns: Weather, Maps, Fishing and Community in the top bar are dropdowns of their subpages (label still links to the section page); below md the bar shows only the current section's dropdown. Lists come from `menuAccordionLinks` and the maps registry via `headerDropdownLinks` in `src/lib/sections.ts`; component `HeaderSectionNav`.
- Brown community section sub-nav bar (the pill row under the header) removed; header dropdowns list the same pages. The cream Back/breadcrumb bar stays.
- **One map system** (`docs/internal/map-handoff.md`): hub at `/map` with four maps; shared `MapLegend` and `MapLayersPanel` (base mode only); per-map search; legacy `/map?…` redirects (#197–#203 and step-6 PR). Mobile layout pass: one `MapOverlayLayout` with fixed slots, compact controls, legend chip, whole-row search results, 280–320px desktop sidebar.
- Header avatar shows the member's `avatarUrl` photo when they have one, using the shared `Avatar` component, and falls back to the initial if they don't or the image fails to load.
- Station data correctness: every NWS field keeps its own observation time, so a backfilled field is no longer passed off with the newest report's age (the "208 mph" gust at MMNV1 was 2.5 h old) and the backfill is capped at the NWS stale cutoff; fields NWS quality control marks X, Q or B are shown with a note and kept out of the headline (the 208 mph gust was flagged `C`, a pass, so QC alone would not have caught it). One per-source cutoff table (`src/lib/mountain-weather/freshness-cutoffs.ts`: stale, drop and headline window) read by the live list, the station page, the headline, the "Live" label, the snow readers and the stored-reading fallback; NWS rows are greyed with their age and dropped at 6 h instead of at 2 h. NRCS SCAN reader: the request now runs through tomorrow's date and times are read as the station's fixed -05:00 data time. Ages on the home panel and Stations table are worked out in the browser from `observedAt`, not from the cached load.

## In progress
- Nothing open. Sentry only needs its env vars set in Vercel to start reporting (`docs/monitoring.md`).

## Next
1. **Synoptic discovery: done 2026-12-07.** One pass over all 1,842 active Synoptic stations in NY, VT, NH and ME found nothing summit-level we lack, and nothing at all within 10 mi of Katahdin, Katahdin Woods and Waters, White Cap or Deboullie (they stay "No live station here"). Added: Monadnock, Warren and Mount Tabor (fire-weather stations, via NWS), Carrabassett (unofficial automated station, via NWS), Bar Harbor NOAA tide station (via NWS), Plymouth airport K1P1 (its old "wind only" exclusion lifted: it reports temperature now), and observers Colebrook, Conklingville Dam (Sacandaga Lake) and Mohonk Lake (via IEM). Skipped: Pinkham Notch (already ours), I-89 Waterbury VTWTR (likely the Compass road station), river gauges, backyard APRS/CWOP stations, Sugarloaf airport and Danby (no report in 24 h), Cadillac RA020 (reports 0.0 °F and 0 mph: a dead sensor). Synoptic is never a source on the site; the script `scripts/mountain-weather/synoptic-discovery.ts` (reads `SYNOPTIC_TOKEN`; Synoptic only accepts the token in the URL) can rerun it.
2. **Done 2026-12-07: NYS Mesonet stations added** (HFAL for Gunks Ridge, VOOR for Thacher, GFAL for Prospect; shown as "Glens Falls (Mesonet)" next to the NWS airport station). The review: of the 127 standard stations we use 21; the rest are not near our places. The snow network adds nothing (its mountain sites are co-located with standard stations we read; snow water equivalent is not in the public feed); skip the profiler and flux networks. Lead only: the `thruway` dataset (roadside Mesonet stations).
3. **Per-column age** (when convenient): show the small grey "1 h 5 min ago" next to humidity, pressure and the other NWS columns when they come from an older report than the row's (the pattern already exists for temperature, wind and gust in `StationsTable.tsx`). Needs the NWS reader to record each field's time.
4. **ASRC (Whiteface summit)** cadence is unverified (feed down since 2026-11-30); its 1 h / 6 h cutoffs in `freshness-cutoffs.ts` are a placeholder until it returns.
5. Jake is walking through the site and will list what to change; those items go here as they come in.
6. **Cleanup plan (Jake approved 2026-12-07; one draft PR per phase).**
   - Phase 1, done: deleted the unused `leaderboard.ts` (it ranked members); wrote down that fishing may show Calculated or Estimated values and weather never does (`HANDOFF.md`, `docs/fishing/DASHBOARDS.md`); this roadmap tidy.
   - Phase 2, done: moved all map code (`src/lib/map-layers/`, `src/lib/map-object/`, loose `src/lib/map-*.ts`) into `src/lib/maps/` (`layers/`, `objects/`). No visible change.
   - Phase 3 (one record per mountain): dropped. Jake closed #225 on 2026-12-10 because it was built before it was clear what the site should do with it. Rethink how the site is structured after the walkthrough (fewer, more question-first pages; possibly one stations list for everything that is measured). One finding worth keeping: about 25 list peaks (mostly Catskill 3500, plus NH Jackson and Willey) have coordinates 150 m to 1.5 km from their summit, so route uploads probably never suggest them.
   - Phase 4 (after the walkthrough): snow sensors and observers (NRCS SCAN, CoCoRaHS, NOHRSC) join the station list with a "measures snow" flag, so they get station pages and Stations table rows.
   - **Site structure plan** (Claude doc "Bannquet site structure plan", started 2026-12-10): five master lists (Stations, Forecasts, Alerts, Places, Crew) each shown pre-filtered with an "All" link; Kind and Where (Land / Water / Both) filters on every list. Phase 1, done: the Stations table has a Where filter and its Type filter is now Kind (observers are their own kind). Phase 2, done: `/weather/stations` has a switch for Weather, Rivers (52 USGS gauges), Tides (the 41 NOAA stations with a live instrument; prediction-only stations stay out) and All (shared columns only: Name, Kind, Where, Main reading, Age, Source). Tide rows show what the station measures and link to its page for live numbers; no new database reads (gauges use the existing 15-minute cache). Phase 3, done for cameras: a Cameras view (16 cameras with no station of their own) joins the switch, the four Mesonet site cameras show as "Camera at this station" on their station's row, `/weather/webcams` redirects to `/weather/stations?kind=cameras` (camera pages stay), and All now has 475 rows. Snow, done: the snow sensors (NOHRSC, CoCoRaHS, NRCS SCAN, the Mansfield stake) were already station rows with pages, so the Stations table now calls them kind Snow and `/weather/stations?kind=snow` is the Weather table pre-filtered to Snow (a table can open with a filter chosen: `initialPicked` in `BrowseTable`). The Snow page (regional snow maps and guidance) stays and links to it. The old Phase 4 above is therefore already done. Phase 4, done: `/weather/alerts` is one Alerts list with All / Land / Water (each side also shows alerts that matter to both, such as floods and high wind; the tag comes from the NWS event name in `alert-where.ts`): NWS alerts, the two avalanche centers' forecasts (Land), and the NYS DOH fish consumption advisories (Water). The Fishing page links to Water alerts and to the river and tide stations. The avalanche page stays. Phase 5, done: `/weather/forecast` has Weather and Tides; Tides holds the all-tide-stations table (702 NOAA stations, each with its predicted tide table) that used to sit on the saltwater page, which now links to it. Sun and moon stay on each place's Forecast tab (they come from USNO per place, so a table for all places would be 90 calls; not built). Next: a map icon on every row with a location; webcams and snow as filtered station views; one Alerts list; tide tables into Forecasts; all radar maps on one labelled page; a possible single Now tab; the Places merge last.
   - Waiting on the walkthrough: the Places list's own map; pages for shelters and fire towers; gauge-to-mountain links; webcams on peak pages. Kept: the Sanity sync and the `peaks` table.

## Parked (cheap, rare)
- **Stale flag in the browser.** The row's greyed-out stale state is fixed at load while the age ticks live, so a page left open for over an hour can show an old age on a row that is not greyed. Fix is small (give each row its cutoff and compare in the browser; no extra site load), but it only matters for long-open tabs.
- **Cadillac Mountain:** no source publishes its summit station; the Live tab shows the Acadia station 2.5 mi away and the Forecast tab covers the summit. Nothing to do.

## On hold or ignored (Jake, 2026-12-07)
- **Home dashboard** (Live, Summits, Fishing, Maps picker, Photos): on hold. Mock it first and get Jake's yes before code.
- **Dependabot** (#147 `@types/node`, and the Next.js 16.4.3 advisory): ignored for now.
- **Resort stations** (Jay, Smugglers', Burke, Gore, Whiteface Ski, Loon, Stowe, Okemo): no usable feed found; dropped.
- **New York road stations:** not planned (no 511NY key).

## Later
- **Station history and trend lines.** Needs Neon room: typed columns, hourly after a week, or daily min/max; check storage and compute first.
- **Relational objects and one site-wide search** across places, stations, webcams, peaks, pins and routes.
- Member-only spot details: logged-out visitors see map pins they cannot open.
- Peaks page cleanup: simplify list and detail, align with challenges, no duplication of Peak Finder.
- Mountain weather "M17" history item (Jake tracks it separately).
- Fishing "Local weather" by a gauge, from the nearest real station (see `stations-decisions.md`).
- Webcams on the floating map preview. (The weather map already has Stations, by type, and Webcams in its legend.)
