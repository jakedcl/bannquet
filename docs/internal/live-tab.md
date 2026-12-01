# The Live tab (place pages)

Every place page (`/weather/<state>/<section>/<place>`) has a **Live** tab: readings from real instruments near the place, right now. It replaced the **Measured** tab in December 2026. Old links (`?tab=measured`) still open it.

This page explains what the tab shows, how it picks stations, where the code lives and how to change it. The rules come from the owner's decisions (see "Why it works this way" at the bottom).

## What the tab shows, top to bottom

1. **A short note** saying each station shows how far away it is and how much higher or lower. On a summit with no station on it: "No weather station on this summit. The stations below are not on it. For the summit itself, use the Forecast tab."
2. **The picked stations** (one card each), described below. Each card shows the station's name (linked to its station page), type, source, distance, elevation and how much higher or lower, then its newest temperature, wind, gust, the station's own feels-like (only if the station reports one) and snow depth, and how long ago it reported. Old reports are greyed out and say so. A station with nothing in the last day says "Not reporting right now."
3. **Observer reports near here.** Up to 3 NWS cooperative observers within 10 mi: snow depth, new snow, precipitation and when they reported. Observers report once a day, so they are never one of the picks.
4. **All other stations within 10 mi**, collapsed. Links only (no readings are fetched for these).
5. **Whiteface summit camera** (UAlbany timelapse) on the four places that have it: Whiteface, Marcy, Algonquin and Colden. It moves to webcams once those exist.
6. **Mansfield summit temperature** (Mount Mansfield only). An NWS text report (RR2) that carries the summit temperature. It stays until a station can have a second route (see the plan board): then it becomes the MMNV1 station's second route and this block goes away.
7. **Road weather.** The nearest state road weather station from New England Compass, with pavement temperature and road surface. It stays as its own block until road stations join the station list; then it becomes one more station.

Air quality (AirNow) moved to the **More** tab: EPA monitors in towns, often far away, and an index rather than a weather reading.

## How stations are picked

All matching is in `src/lib/mountain-weather/place-stations.ts`. It runs on each page load from saved files only (the station list, `config/mountain-weather/station-locations*.json` and `config/mountain-weather/places.json`). It fetches nothing and calculates no score: each pick is a plain sort on one measure. The numbers are in `RULES` at the top of that file.

For every station with a location (cameras left out), it works out the distance to the place and the elevation gap (place minus station). Then:

| Step | Rule |
|---|---|
| **At the place** | Any station within **1 mi and 500 ft** is labeled "On the summit" (or "At this place" for a base or town). If there are any, they are the picks and nothing else is picked. Mount Washington shows two: the Observatory tower and the NWS station. |
| **If the at-place station is silent** | When none of the at-place stations has a reading right now, the page also shows the two picks below, worked out among the other stations, under a note: "The station on this summit is not reporting right now, so the closest other stations are shown too. They are not on it." Today this is Whiteface (the UAlbany summit feed is down). |
| **Closest in elevation** (summits only) | Among stations within **10 mi**, the one whose elevation is nearest the summit's. If none of them is within **1,500 ft** of the summit, it looks out to **15 mi** instead. |
| **Nearest** | The station closest on the map, at any elevation. If it is the same station as the elevation pick, it is shown once as "Closest in elevation and nearest". |
| **Bases and towns** | Only the nearest station (every valley station is at about the same height, so an elevation pick would wander far for nothing). |
| **Observers** | Never a pick. Up to 3 within 10 mi, listed on their own. |

Examples (from `docs/internal/live-tab-report.md`):

- **Mount Lafayette:** closest in elevation is Cannon summit (2.7 mi, 1,207 ft lower); nearest is Franconia Notch (2.2 mi, 3,474 ft lower). Moosilauke is closer in elevation but 14 mi away, and Cannon is within 1,500 ft, so the pick stays within 10 mi.
- **Sugarloaf:** nothing within 10 mi, so the pick looks to 15 mi and finds Saddleback summit (11.4 mi, 222 ft lower).
- **Camel's Hump:** Mad River Glen midstation (closest in elevation) and Buels Gore road station (nearest).
- **Tannersville:** the Tannersville NY Mesonet station, 2 mi away.

### The review report

`docs/internal/live-tab-report.md` lists, for all 90 places, what the old Measured tab showed and what the Live tab shows now. Regenerate it after changing the rules or adding stations:

```bash
npx tsx scripts/mountain-weather/report-place-stations.ts > docs/internal/live-tab-report.md
```

## Where the readings come from

`src/lib/mountain-weather/read-place-live.ts` asks the Stations table's own loader (`loadMountainConditionsReport({ only })` in `measured-conditions.ts`) for just the picked stations and observers. So a station reads exactly the same on the Live tab, the Stations table and Extremes, with the same stale and "not reporting" rules. A source with no wanted station is not fetched at all.

## Changing things

| To... | Do this |
|---|---|
| Change a distance or elevation rule | Edit `RULES` in `place-stations.ts`, run the tests and regenerate the report. The tests in `place-stations.test.ts` pin a few examples (Lafayette, Sugarloaf, Mansfield, Mount Washington); update them if a change is meant to alter those. |
| Add a station | Add it to the station config as before, then rerun `npx tsx scripts/mountain-weather/build-station-locations.ts` so it has a location. A station with no location is never matched. Stations whose operator publishes no coordinates go in `station-locations-hand.json` with a stated basis, flagged approximate. |
| Change what a card shows | `src/components/mountain-weather/LiveStationsSection.tsx`. |
| Move a block between tabs | The tab list and which block goes where is in `src/app/weather/[state]/[section]/[place]/page.tsx`. The More tab's source list is `page-sources.ts`. |

## Files

- `src/lib/mountain-weather/place-stations.ts`: the matching rules (and `place-stations.test.ts`).
- `src/lib/mountain-weather/read-place-live.ts`: reads the readings and the Whiteface timelapse.
- `src/components/mountain-weather/LiveStationsSection.tsx`: the cards.
- `src/lib/mountain-weather/station-locations.ts`, `config/mountain-weather/station-locations.json` (generated) and `station-locations-hand.json` (owner-placed pins): where each station is.
- `config/mountain-weather/station-bindings.json`: the old NWS-only bindings. No longer used to pick stations for the tab, but still used for three things: which NWS stations exist at all (the station list is built from it), which places show the Whiteface timelapse, and the Snow tab's snow bindings script. Do not delete it.

## Not done yet

- **Road stations as stations.** Pavement data is still the separate New England Compass block. Before adding pavement to stations, compare New England Compass with IEM (coverage and terms) and pick one primary route per measurement so nothing is duplicated.
- **Webcams.** The Whiteface timelapse becomes a webcam linked to its places; the two Sugarbush stake cameras leave the station list.
- **Second routes.** Mansfield's RR2 report becomes a second route for MMNV1.
- **The Snow tab** still uses its own older snow bindings (`snow-measured-bindings.ts`); it could use `place-stations.ts` too.

## Found while building (2026-12-01)

- **New England Compass wind is in tenths of a metre per second**, not mph. The reader had shown the raw number as mph (Franconia Notch read "109 mph" beside a 50 mph NWS gust). Compared on 2026-12-01 with the same 18 New Hampshire stations on IEM, which states its units: Compass 112 at Franconia Notch is 11.2 m/s (25 mph) and IEM had 21 kt; 17 of 18 agreed within rounding. It is now converted to mph (`parse/compass-ess-units.ts`, with a test). Temperatures and pressure in the same feed were already read as tenths.
- **The same road station through two feeds.** Compass "93 S 108.2 RWIS - LaFayette" and NWS "Franconia Notch (I-93)" (NHFN1) look like the same NHDOT station (both 2.2 mi from Lafayette). This is the duplicate the road-station work must resolve: one station, one primary route per measurement.
- **The forecast header calculates.** The place header says, for example, "Forecast is for 3,579 ft. The summit is 1,670 ft higher, so expect about 6° colder." That is a calculation from elevation, on the Forecast side (not the Live tab). It is on the audit list with the forecast feels-like (switch to NWS apparent temperature).

## Why it works this way

Decided with the owner on 2026-12-01:

- A station is never said to measure a place unless it is on it (within 1 mi and 500 ft). Everything else says how far away and how much higher or lower it is.
- No calculated "best station" score: two plain picks, closest in elevation and nearest. The 1,500 ft threshold and the 10 and 15 mi distances are simple cut-offs, written down here.
- Worked out on every load (not a saved file), because it is cheap and uses only saved files.
- Observers report once a day, so they do not take a pick; they get their own line.
- The tab is named Live. Air quality is not a weather reading near the mountain, so it went to More.
