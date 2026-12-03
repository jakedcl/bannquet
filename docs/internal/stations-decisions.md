# Conditions page: decisions (2026-11)

Walkthrough of the old Conditions page (now `/weather/stations`, with extremes at the top; `/weather/extremes` redirects) and the home ticker. The rule behind all of it: **be honest about what a reading is.**

## What was wrong
- The page listed ~87 peaks, but read them from only 39 stations. Saranac Lake airport stood in for 14 peaks (Algonquin: 20 mi away, 3,451 ft lower).
- Only 4 stations are really on a summit (Whiteface `A4090`, Mount Washington `KMWN`, Cadillac `A3672`, Mansfield `MMNV1`). 62 of 87 places were read from a station at least 1,000 ft below them.
- Some "stations" were river and lake gauges. `KHIE` was labeled "Mount Washington Regional Airport" but is in Whitefield, ~14 mi away.

## What changed
- **Live conditions are based on weather stations, not mountains.** Each reading is named for the place the station is in (a town, or the mountain it is on). No peak name is attached to a reading from a station that is not on that peak.
- **Page layout:** the three headline stats, then Summit stations, then Towns and valley stations (searchable), then a list of stations that are not reporting. "Forecast for each place" is unchanged (it is a forecast, labeled as one).
- **The headline stats** (highest wind, highest temp, lowest temp; the third was "coldest feels-like" until 2026-11-30, when we stopped calculating feels-like: it ranked numbers we worked out ourselves from temperature and wind against ones stations reported) look at every station and name the one they came from. The old "prefer summit stations" rule and the SUMMIT/VALLEY label words are gone.
- **8 gauges removed from this page:** `PHCN6`, `MTRN6`, `CHIN6`, `BIGN6`, `LMTN6`, `BLTN3`, `WRSV1`, `OSLN3`. Their entries stay in `station-bindings.json` (nothing deleted). Esopus Creek at Coldbrook and the Saco at Bartlett are already in /fishing via USGS.
- Where the data lives: `config/mountain-weather/stations.json` (names, summit list, exclusions; hand-kept, nothing regenerates it). A test fails if a bound station is neither named nor excluded.
- `/api/weather/extremes` now returns `stations` and `missing` (was `spots`).

## Not changed (decided later)
- Place pages (Measured tab) still show the nearest station, labeled Valley or Summit, including the excluded gauges. Same honesty problem as above; separate decision.
- A peak with no station on it should say "No live station on this mountain. Nearest reading: <town>, <miles>, <feet lower>" instead of putting a valley temperature in its tiles.
- /fishing could show "Local weather" by a gauge, from the nearest real weather station to the gauge (not the peak bindings). Belongs to the fishing redesign (`roadmap.md`).
- Finding more real summit sensors (ski areas, observers, CWOP, MADIS) is a research question, not a code one.
- Known: right now Whiteface, Cadillac and Mansfield publish no recent observations, so often only Mount Washington is live in the summit table. The page lists the ones not reporting.
- The ticker endpoint also loads the forecast for every place just to show three numbers; not measured, worth a look.
