# Bannquet roadmap

The one place for what is done, in progress, next and later. Any session or agent should read this after `AGENTS.md`. Update it in the same PR as the work. Last updated 2026-12-03.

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
- No leaderboards or comparisons between members.

## Done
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
- **Platform upgrade P0 monitoring.** Sentry error tracking (off until env vars are set), structured JSON logs for upstream failures, `GET /api/health`, and a GitHub Actions cron that fails and opens an issue when the site or a key feed is down. See `docs/monitoring.md`.

## Next
0. **Station data follow-ups.** Left over from the station data correctness PR:
   - ASRC (Whiteface summit) cadence is unverified (feed down since 2026-11-30); its 1 h / 6 h cutoffs in `freshness-cutoffs.ts` are a placeholder until it returns.
   - The row's `stale` flag and the "Last report ... ago" line are still fixed at load; only the age numbers are live in the browser. Move the stale test to the client too if stale rows should grey out between refreshes.
   - NWS columns other than temperature, wind and gust (humidity, pressure and so on) can still come from a report up to 90 min older than the row's time; they carry no age of their own yet.
1. **Home dashboard** per the decisions above: Live, Summits, Fishing, Maps picker, Photos. Mock it first and get Jake's yes before code.
2. **Section menus** for Maps, Community and Fishing like `/weather`; move the fishing tables to their own pages with redirects.
3. **Stations table**: it opens folded to 8 of ~350 rows, so people miss stations. Unfold, or move the search box up.
4. Small cleanups: Dependabot PRs #146-#148 (and #55 / the Next.js 16.4.3 advisory, on hold until Jake decides). #161 (USGS medians cron) was dropped: closed unmerged, no table or cron was ever applied; medians stay on the cached request path.

## Later
- **Station history and trend lines.** Needs Neon room: typed columns, hourly after a week, or daily min/max; check storage and compute first.
- **Relational objects and one site-wide search** across places, stations, webcams, peaks, pins and routes.
- Member-only spot details: logged-out visitors see map pins they cannot open.
- Peaks page cleanup: simplify list and detail, align with challenges, no duplication of Peak Finder.
- Mountain weather "M17" history item (Jake tracks it separately).
- Fishing "Local weather" by a gauge, from the nearest real station (see `stations-decisions.md`).
- Check whether the fishing overhaul note that used to be here is fully shipped; remove anything left over.
