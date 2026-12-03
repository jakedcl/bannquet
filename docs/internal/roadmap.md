# Bannquet roadmap

The one place for what is done, in progress, next and later. Any session or agent should read this after `AGENTS.md`. Update it in the same PR as the work. Last updated 2026-12-03.

## Decisions Jake has made (do not re-ask)
- **One home dashboard.** Home (`/`) holds the live panels: Live across the Northeast, Summit forecast, Fishing, a Maps picker, and Recent photos (about five panels, compact). Same look for everyone; nearly all data is public (only `/settings`, `/account`, `/admin`, `/upload` need sign-in).
- **Section pages become menus.** `/weather`, `/map`, `/community`, `/fishing` each become a list of rows with subtitles linking to everything in that section, the way `/weather` already does. No live panels on them.
- **Fishing split.** `/fishing` becomes a menu. The freshwater and saltwater tables get their own pages (`/fishing/freshwater`, `/fishing/saltwater`). Old links must redirect.
- **Community on home is photos only.** No posts, pins or routes on home.
- **State pages stay** (they feel professional), even if little links to them.
- **Sources** live only at `/sources` (tabs for weather, fishing, maps, Peak Finder), reached from the menu and footer. No "Sources" buttons inside other pages. Each page's own "Sources for this page" list stays.
- **Free tier only.** Neon is on the free plan and December compute is near the 100 CU-hour cap. Keep database reads off hot paths, cache public reads, no frequent writes. No new API keys. See `docs/environments.md`.
- **Data honesty** (HANDOFF.md): name the physical station, never infer or calculate, label measured vs manual vs forecast, show each reading's age.
- No leaderboards or comparisons between members.

## Done
- Home: Find button removed, recent photos strip (12, cached 10 min), crew panel removed (#179, #186).
- New Live across the Northeast panel: 2x2 grid, real same-station extras (#180).
- `/sources` with tabs; fishing sources moved there; in-page Sources links removed (#179, #183).
- `/weather/radar` rename; Places List/Map toggle with small pins (#179).
- Stations: each not-reporting station says why (#184); last good reading is stored per station and shown, labelled old, when a source does not answer (#185, table `station_latest_readings`, applied on Neon `main` and `preview`).
- Chat polling backs off when quiet; home photos cached (#186).

## In progress (draft PRs, not merged)
- #187 Home: Summit forecast and Fishing panels in the Live-panel style; Radar subtitle on `/weather`.
- NOHRSC snow table parser fix (broken since 2026-12-01) and a cap on how many source requests fire at once (likely cause of the 2026-12-03 timeouts).
- Weather HANDOFF items: station 404s, conditions-* renames, NWS feels-like, remove "expect about N° colder" estimates.
- Place Snow tab rebuild.
- Audit of stale cutoffs per source (read-only report; nothing changes until Jake sees it).

## Next
1. **Home dashboard** per the decisions above: Live, Summits, Fishing, Maps picker, Photos. Mock it first and get Jake's yes before code.
2. **Section menus** for Maps, Community and Fishing like `/weather`; move the fishing tables to their own pages with redirects.
3. **Maps structure.** `/map` and the four maps (community, weather, fishing, backcountry) need a more standard structure and better UX. Look at the current hub and each map, then propose. Folds in the old "richer map" idea (one map with photos, pins, weather, fishing spots and region layers).
4. **Stale cutoffs**: apply the audit's per-source cutoffs once Jake agrees.
5. **Stations table**: it opens folded to 8 of ~350 rows, so people miss stations. Unfold, or move the search box up.
6. Small cleanups: Dependabot PRs #146-#148 (and #55 / the Next.js 16.4.3 advisory, on hold until Jake decides), #161 USGS medians cron.

## Later
- **Station history and trend lines.** Needs Neon room: typed columns, hourly after a week, or daily min/max; check storage and compute first.
- **Relational objects and one site-wide search** across places, stations, webcams, peaks, pins and routes.
- Member-only spot details: logged-out visitors see map pins they cannot open.
- Peaks page cleanup: simplify list and detail, align with challenges, no duplication of Peak Finder.
- Mountain weather "M17" history item (Jake tracks it separately).
- Fishing "Local weather" by a gauge, from the nearest real station (see `stations-decisions.md`).
- Check whether the fishing overhaul note that used to be here is fully shipped; remove anything left over.
