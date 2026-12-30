# The Live tab (place pages)

Every place page (`/weather/<state>/<section>/<place>`) has a **Live** tab: readings from real instruments near the place, right now. It replaced the **Measured** tab in December 2026. Old links (`?tab=measured`) still open it.

This page explains what the tab shows, how it picks stations, where the code lives and how to change it. The rules come from the owner's decisions (see "Why it works this way" at the bottom).

## What the tab shows, top to bottom

1. **A short note** saying each station shows how far away it is and how much higher or lower. On a summit with no station on it: "No weather station on this summit. The stations below are not on it. For the summit itself, use the Forecast tab."
2. **One scrolling row of station cards.** Every nearby station that has a current reading gets a card: stations on the place, the elevation and nearest picks, every other live station within 10 mi, up to 3 observers, and nearby snow-depth stations. Each card opens with what it is: **Live weather station** (green, only for a weather station whose reading is under an hour old), otherwise **Weather station**, **Observer report** or **Snow report**, followed on the same small line by the age and source. Then it shows the station's name (the card links to its station page) with distance and how much higher or lower when it is not on the place, its newest temperature, wind and gust, snow depth, and new snow when there is any. Precipitation and the rest are on the station page. Late readings are greyed. Cards are ordered by how well the station stands in for the place: closer in miles and elevation first, with a current live reading ahead of a daily observer or a late report. A slightly late nearby station still beats a fresh far one. A station with nothing to show is a text link under **No recent report**.
3. **Snow depth nearby.** Up to 3 snow-table stations within 10 mi (NOHRSC, CoCoRaHS, NRCS SCAN, Mansfield HYD). They have station pages and appear on the Snow tab too; they never take the elevation or nearest weather pick.
4. **Observer reports near here.** Up to 3 NWS cooperative observers within 10 mi: snow depth, new snow, precipitation and when they reported. Observers report once a day, so they are never one of the picks.
5. **Place webcams** — explicit `placeIds` on cameras from `catalog_webcams` plus optional distance matches from `place-webcams.ts` (see `docs/internal/webcams.md`). Availability checks read `catalog_webcams`.
6. **Road weather** is not a separate block. State road weather stations are ordinary stations of type **Road** and can be a pick like any other (labeled "Road", with a note that they sit beside a highway). Their cards add the pavement temperature and the road surface. See `docs/internal/road-stations.md`.

**Mansfield:** MMNV1 is the summit pick; when the NWS observation has no temperature, the MMNV1 card fills it from the latest RR2 (second route). The snow stake is station `MANSFIELD-HYD` (same approximate pin as MMNV1; exact stake coordinates unverified). SCAN #2041 replaces NOHRSC `MMSV1` on the Snow tab.

Air quality (AirNow) moved to the **More** tab: EPA monitors in towns, often far away, and an index rather than a weather reading.

## How stations are picked

All matching is in `src/lib/mountain-weather/place-stations.ts`. It runs on each page load from the Postgres catalog: the station list (`catalog_station_feeds`, blob fallback), station pins (`catalog_station_locations`, blob fallback), and the place coordinates already loaded for the page from the `mountain_weather_places` blob (`src/lib/mountain-weather/places.ts`). It fetches nothing and calculates no score: each pick is a plain sort on one measure. The numbers are in `RULES` at the top of that file.

For every station with a location (cameras left out), it works out the distance to the place and the elevation gap (place minus station). Then:

| Step | Rule |
|---|---|
| **At the place** | Any station within **1 mi and 500 ft** is labeled "On the summit" (or "At this place" for a base or town). If there are any, they are the picks and nothing else is picked. Mount Washington shows two: the Observatory tower and the NWS station. |
| **If the at-place station is silent** | When none of the at-place stations has a reading right now, the page also shows the two picks below, worked out among the other stations, under a note: "The station on this summit is not reporting right now, so the closest other stations are shown too. They are not on it." Today this is Whiteface (the UAlbany summit feed is down). |
| **Closest in elevation** (summits only) | Among stations within **10 mi**, the one whose elevation is nearest the summit's. If none of them is within **1,500 ft** of the summit, it looks out to **15 mi** instead. |
| **Nearest** | The station closest on the map, at any elevation, but only within **15 mi** (`nearestMaxMiles`). If it is the same station as the elevation pick, it is shown once as "Closest in elevation and nearest". |
| **Nothing in range** | A place with no station on it and none within 15 mi shows "No live station here" and points to the Forecast tab (Jake, 2026-12-07). Today that is Hadley, Gunks Ridge, Katahdin, Katahdin Woods and Waters, White Cap, and Deboullie. |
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

`src/lib/mountain-weather/read-place-live.ts` asks the Stations table's own loader (`loadMountainConditionsReport({ only })` in `measured-conditions.ts`) for every station the place lists: the picks, observers, snow-depth stations, and every other live station within 10 mi. That loader reads which stations to fetch from `catalog_station_feeds`. So a station reads exactly the same on the Live tab, the Stations table and Extremes, with the same stale and "not reporting" rules. A source with no wanted station is not fetched at all. If `catalog_station_feeds` is empty, the load throws `CatalogUnavailableError`. The Mount Washington Observatory mesonet is one request for every station, so reading Auto Road and Cog stations on a Presidential Range page does not add a second mesonet call.

## Changing things

| To... | Do this |
|---|---|
| Change a distance or elevation rule | Edit `RULES` in `place-stations.ts`, run the tests and regenerate the report. The tests in `place-stations.test.ts` pin a few examples (Lafayette, Sugarloaf, Mansfield, Mount Washington); update them if a change is meant to alter those. |
| Add a station | Add it to the station config as before, then rerun `npx tsx scripts/mountain-weather/build-station-locations.ts` so it has a location. A station with no location is never matched. Stations whose operator publishes no coordinates go in `station-locations-hand.json` with a stated basis, flagged approximate. |
| Change what a card shows | `src/lib/mountain-weather/station-card.ts` (what goes on the card) and `src/components/mountain-weather/LiveStationsSection.tsx` (how it looks). Stations with nothing to show become text links under the cards. Card order is `stationPlaceFit` in `place-unified-stations.ts`. |
| Move a block between tabs | The tab list and which block goes where is in `src/app/weather/[state]/[section]/[place]/page.tsx`. The More tab's source list is `page-sources.ts`. |

## Station distance on cards

Straight-line distance is from the place coordinates in the `mountain_weather_places` blob to the station pin in `catalog_station_locations` (great-circle, shown as km and mi). Cards say **distant — not a local reading** when that distance is over **15 km** (~9.3 mi). They say **large elevation gap** when the station is not at the place and the vertical gap is over **1,500 ft**. These flags do not remove stations from the list. Elevation picks within **50 ft** of each other break ties by distance (`place-stations.ts`).

## Files

- `src/lib/mountain-weather/place-stations.ts`: the matching rules (and `place-stations.test.ts`).
- `src/lib/mountain-weather/place-unified-stations.ts`: merges live, observer and snow rows into one card list and ranks them (`place-unified-stations.test.ts`).
- `src/lib/mountain-weather/place-station-display.ts`: distance labels and flags (`place-station-display.test.ts`).
- `src/lib/mountain-weather/read-place-live.ts`: reads the picked station reports and webcam embeds.
- `src/lib/mountain-weather/place-webcams.ts`: webcam distance rules (`place-webcams.test.ts`, `npm run report:place-webcams`).
- `src/components/mountain-weather/LiveStationsSection.tsx`: the cards.
- `src/lib/mountain-weather/station-locations.ts`: where each station is at runtime (`catalog_station_locations`, with the `station_locations` blob as fallback). Git `config/mountain-weather/station-locations.json` (generated) and `station-locations-hand.json` (owner-placed pins) are the authoring files; deploy sync copies them into `catalog_station_locations`.
- `config/mountain-weather/station-bindings.json`: the old NWS-only bindings. No longer used to pick stations for the tab, but still used for three things: which NWS stations exist at all (the station list is built from it), which places show the Whiteface timelapse, and the Snow tab's snow bindings script. Do not delete it.

## Snow-depth station directory

NOHRSC and CoCoRaHS pins from `snow-measured-bindings.json` (minus duplicates `KMWN`, `MMNV1`, `LBKV1`) plus NRCS SCAN and `MANSFIELD-HYD` live in `config/mountain-weather/snow-depth-stations.json` (rebuild with `scripts/mountain-weather/build-snow-depth-stations.mjs`). Each has a station page and coordinates from the NOHRSC catalog.

## Not done yet

- **The Snow tab** still lists bindings explicitly for the "On the ground" table; readings come from the same station loader as Live.

## Found while building (2026-12-01)

- **New England Compass wind is in tenths of a metre per second**, not mph. The reader had shown the raw number as mph (Franconia Notch read "109 mph" beside a 50 mph NWS gust). Compared on 2026-12-01 with the same 18 New Hampshire stations on IEM, which states its units: Compass 112 at Franconia Notch is 11.2 m/s (25 mph) and IEM had 21 kt; 17 of 18 agreed within rounding. It is now converted to mph (`parse/compass-ess-units.ts`, with a test). Temperatures and pressure in the same feed were already read as tenths.
- **The same road station through two feeds.** Compass "93 S 108.2 RWIS - LaFayette" and NWS "Franconia Notch (I-93)" (NHFN1) look like the same NHDOT station (both 2.2 mi from Lafayette). This is the duplicate the road-station work must resolve: one station, one primary route per measurement.
- **Forecast elevation note:** The place header names the NWS grid elevation and how far the summit or base is above or below it. It does not guess how much colder or warmer that implies.

## Why it works this way

Decided with the owner on 2026-12-01:

- A station is never said to measure a place unless it is on it (within 1 mi and 500 ft). Everything else says how far away and how much higher or lower it is.
- No calculated "best station" score for the old picks: two plain picks, closest in elevation and nearest. The 1,500 ft threshold and the 10 and 15 mi distances are simple cut-offs, written down here.
- The card row now shows every nearby station that is reporting, ranked by closeness to the place (miles plus height gap) and how current the reading is (Jake, 2026-12-30).
- Worked out on every load (not a saved match file), because it is cheap and uses only the catalog already stored for stations, pins, and the place.
- Observers report once a day, so they do not take a pick; they get their own line.
- The tab is named Live. Air quality is not a weather reading near the mountain, so it went to More.
