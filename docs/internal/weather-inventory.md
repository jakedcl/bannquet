# Weather: what every page shows today, and where it goes

Inventory for UI revamp stage 4a. Taken from the code and the live pages
(Mount Washington, Mount Mansfield, Mount Marcy, Katahdin, and every hub
page) on 2026-11-19. Rule: nothing is dropped without Jake's say. Every
item below has a place in the new layout.

Jake's calls (2026-11-19):
- Developer notes: rewritten in plain words in a collapsed "About these
  sources" panel at the end of More.
- Hub States list: dropped; its section and place counts moved onto the
  state cards.
- Freezing level (FZL / RADAT): not shown. The panel is removed and the
  place page no longer fetches it; More sources keeps a plain link to the
  NWS product.

## Place page (`/weather/[state]/[section]/[place]`)

Today: 20 stacked sections on one page. New: a header, then five tabs
(`?tab=forecast|measured|snow|maps|more`). Each tab only loads its own
sources. A tab with no data for that place is hidden.

### Header (always shown, above the tabs)

| Today | New |
|---|---|
| Breadcrumb line, title, Summit/Base eyebrow | Back bar crumbs; green hero with eyebrow "Section · state · elevation", place name |
| Elevation line (NWS ft or catalog ft), office, lat/lon | Hero sub-line: elevation with its source, NWS office. Lat/lon moves to More |
| Now (from the NWS grid "Now" row): temp, sky, wind, gusts | Hero: big temperature, feels like, wind arrow and gusts, labeled "NWS forecast for this map point, not a measured reading" (as the boards do) |
| `PlaceConditionsAlertsStrip`: active NWS alerts at the place | Strip above the forecast card (place hazards only); full cards on Alerts hub |
| `AvalancheStatus`: center status chip (MWAC, NYSAC) | Avalanche strip under the alerts on every tab, linking to the Snow tab |
| Sun & moon (only inside its section today) | Sunrise and sunset line under the tabs; full table stays in More |

### Forecast tab (default)

| Today | Source | New |
|---|---|---|
| Forecast at a glance: next 3 periods, next days, grid vs catalog elevation | NWS gridpoint | First panel, with the source and freshness line |
| Basic forecast "Now" block (feels like, wind chill, RH, visibility, dewpoint, sky cover, PoP, QPF) | NWS gridpoint | "Right now (forecast)" reading tiles |
| Hourly forecast (156 periods) | NWS hourly | Next 48 hours strip with temperature line and wind bars (boards). "All hours" opens the full table |
| 7-day periods (detailed text) | NWS | Period rows (Today, Tonight, ...) with the full text |
| Grid time series (QPF, snowfall, ice, ceiling, gusts, ...) | NWS gridpoint | Collapsed "Grid details" panel. Fix: ceiling prints 100.0000032 ft today; round it |
| Mountain forecast (enhanced hourly table, BTV places) | NWS BTV mountain point | Own panel, BTV places only |
| Elevation profile (Mansfield) | NWS BTV, derived | Own panel where it exists |
| Recreation forecast (REC), one or two elevation bands | NWS BTV, GYX | Panel per band, labeled with the band |
| allLocations narrative (summit and mid-elevation) | NWS GYX | Panel per location |
| Ridge / balloon wind forecast | NWS BTV | Panel |
| Freezing level (FZL / RADAT) | NWS (balloon, measured) | Removed (Jake). Link only under More sources |
| Bulletins: AFD (all subsections), HWO, aviation, marine, watches | NWS office | Collapsed "Forecaster discussion and outlook" at the end of the tab |

### Live tab (was Measured, until December 2026)

Full explanation: `docs/internal/live-tab.md`.

| What | Source | How it shows |
|---|---|---|
| Stations at the place, or else the station closest in elevation and the nearest | Every station source (NWS, MW Mesonet, NY Mesonet, UAlbany, resorts, road), through the Stations table's loader | Cards in one scrolling row, ranked by closeness and how current the reading is; MMNV1 fills temperature from RR2 when NWS has none |
| Snow depth nearby (up to 3 within 10 mi) | NOHRSC table, CoCoRaHS, NRCS SCAN, Mansfield HYD | Station cards; not weather picks |
| Observer reports within 10 mi | NWS cooperative observers via IEM | Cards when they have a report, never a pick (they report once a day) |
| Every other station within 10 mi | Station list | Read live; a card when the station has a reading, otherwise a **No recent report** link |
| Place webcams | `webcams.json` + `place-webcams.ts` | Explicit `placeIds`, optional dynamic links within 10 km; embed or link per `docs/internal/webcams.md`. Report: `npm run report:place-webcams`. |

Air quality (AirNow) moved to the More tab.

### Snow tab

| Today | Source | New |
|---|---|---|
| Avalanche center (MWAC, NYSAC): status, danger, problems | Avalanche centers | First panel with the danger scale and aspect rose (boards). "No issued forecast does not mean low danger" stays |
| Avalanche weather guidance (AVG), one or more points | NWS | Panel per point |
| Nearest measured snow (NOHRSC / CoCoRaHS table, summit vs valley rows) | NOHRSC, CoCoRaHS | Table panel; "no report" rows say so |
| Snowfall reports nearby (IEM local storm reports, 14 days) | IEM | Panel |
| Mansfield snow depth climatology | NWS BTV | Panel (Mansfield only). Live stake is station `MANSFIELD-HYD`. |
| Office storm bulletin (PNS) | NWS | Panel, labeled "may include distant places" |
| WPC probabilistic snowfall images | WPC | Image grid |
| NOHRSC modeled layers, NERFC composites | NOHRSC, NERFC | Image grids |

### Radar tab

| Today | Source | New |
|---|---|---|
| Radar: Northeast mosaic and nearest WSR-88D loop | NWS RIDGE | Map tiles with play controls (boards), frame time shown |
| Satellite: GOES-19 GeoColor, GLM lightning | NOAA STAR | Map tiles |

### More tab

| Today | Source | New |
|---|---|---|
| Sun & moon (all USNO fields, moon phase) | USNO | Table panel |
| Land & trail resources (forest alerts, MWOBS, 511, fire danger, drought links) | various | Link rows labeled link only |
| County drought | US Drought Monitor | Panel with the categories |
| More sources: NWS office products, guidance, land/access/research, each labeled In UI or Link only | various | Grouped link rows with the "Link only" tag (boards) |
| Coordinates, NWS office | config | Facts panel |
| Developer notes shown to everyone (USNO API details, "DEC pages block scripted access (403)", AirNow key, Compass camera feed) | n/a | Rewritten in plain words in a collapsed "About these sources" panel at the end of More |

## Hub (`/weather`)

| Today | New |
|---|---|
| Title, "90 peaks and bases..." | Green hero with photo (boards) and the same line |
| Live across the Northeast (highest wind, highest temp, coldest feels-like) | Green live panel, "All ›" to Conditions |
| Find a mountain (search all places) | Search panel |
| State cards with each section's glance row (icon, hi/lo, phrase, precip, wind, alerts) | Same, restyled as boards' state panels |
| Links: Conditions, Snow, Maps | Shortcut rows |
| States list | Dropped (Jake); section and place counts are on the state cards |
| Mount Marcy and Mount Washington links | Shortcut chips |

## State (`/weather/[state]`) and section (`.../[section]`)

| Today | New |
|---|---|
| Title | Green hero |
| Bulletins (AFD with subsections, HWO) | Collapsed "Bulletins" panel (boards) |
| Places by section, each place's glance row | Grouped list (boards): section header rows, place rows with icon, hi/lo, phrase, precip and wind, "All N places in ..." |
| More sources | Same grouped link rows at the end |

## Conditions, Snow, Avalanche, Maps hubs

| Page | Today | New |
|---|---|---|
| Conditions | Live measured extremes, measured spots table, place forecast lines | Same three panels, restyled; tables in the new table style |
| Snow | WSSI and winter links, WPC, NOHRSC, NERFC images, Mansfield stake, link to Avalanche | Same panels; Avalanche as a shortcut row |
| Avalanche | MWAC, NYSAC, AVG points, example place links | Panels per center with the danger scale; AVG point rows |
| Avalanche point | Center guidance and AVG for that point | Same, restyled |
| Weather maps | Radar, satellite, alerts, SPC and CPC outlooks | Same, as map tiles and outlook panels |

## Shared pieces to build (from `Wx-Kit`)

Source and freshness line, reading tile, 48-hour strip with charts, period
row, alert card, avalanche danger scale and aspect rose, wind arrow,
link-only row, map tile with play controls, place glance row, live panel.

## Not built (Phase 2 ideas on the boards, need new data)

Snowfall by period, snow depth by elevation, summit and valley side by
side, last 24 hours at a station, climate normals and records, alerts for
saved places, Mansfield snow depth history.
