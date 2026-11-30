# Station pages: plan (2026-11-30)

Goal: a page for each weather station, `/weather/stations/<id>`, that shows everything its source offers, nicely, with the source and units named. The Conditions table links to it. It replaces the raw-data links (the NY Mesonet one downloads a CSV) with a real page on Bannquet.

Principles carried over from Conditions: name every reading for the physical station and place; say where it came from; never estimate; a reading with no usable time stamp is never shown; old readings are shown greyed with their age, never as current.

## 1. Where the data goes today

| Source | Reader | What the reader keeps | What the source also sends |
|---|---|---|---|
| NWS stations | `readers/nws-station.ts` | **Everything.** `NwsStationLatest.fields` is already a list of `{key, label, value, unit, qualityControl, qcFailed}`. Place pages' Measured tab already shows it. | Nothing dropped. |
| Mount Washington Observatory mesonet | `readers/mesonet-mwo.ts` | temperature, wind, gust, elevation | second temperature sensor, dew point, humidity, pressure, wind min and direction, solar, precipitation, snow depth, snowfall, snow water equivalent, soil temperature and moisture, sensor heights, station notes, several wind sensors per station |
| NY Mesonet | `readers/nys-mesonet.ts` | temperature (2 m), wind, gust, elevation | temperature at 9 m, humidity, station pressure, wind direction, solar, precipitation since 00Z, soil temperature at 3 depths, soil moisture at 3 depths, snow depth |
| Saddleback (WeatherLink) | `readers/weatherlink-embed.ts` | temperature, feels like, wind | day high and low with times, wind direction, humidity, barometer and trend, rain, seasonal rain, the day's peak gust and when it happened |
| Whiteface summit (ASRC) | `readers/asrc-whiteface-summit.ts` | temperature, feels like, wind | 24 h max and min temperature with times, max gust, wind direction, humidity, pressure (names from the dashboard script; never seen with live data) |

The NWS reader is the model to copy: every reader returns a **list of fields**, and the Conditions loader picks the five numbers it needs from that list.

## 2. Design

### Shared shape

```ts
type StationField = {
  key: string;            // stable: 'temperature', 'wind_speed', 'soil_temperature_5cm'
  label: string;          // 'Air temperature'
  group: 'temperature' | 'wind' | 'moisture' | 'pressure' | 'precipitation' | 'snow' | 'soil' | 'radiation' | 'other';
  value: number | string | null;
  unit: string | null;    // as shown: '°F', 'mph', 'in'
  sensor?: string;        // 'Foxboro anemometer', 'Sensor 2'
  primary?: boolean;      // the one the Conditions table uses
  observedAt?: string | null;  // when it differs from the station's newest time
  qc?: 'ok' | 'failed' | 'unchecked';
};

type StationSnapshot = {
  id: string;             // unique across sources (see below)
  source: ConditionsSource;
  name: string;
  tag: StationTag;
  state: string;
  lat/lon/elevationFt: number | null;
  observedAt: string | null;
  fields: StationField[];
  details: Array<{ label: string; value: string }>;   // sensor heights, land use, notes, station start date
  sourceUrl: string;      // the source's own page or feed
};
```

Each reader gets a `parse...Fields()` that returns `StationField[]`, next to the existing parser (and tests built on the fixtures already in the repo). The Conditions loader then reads the five numbers it needs from `primary` fields, so there is **one** parse per source and the table and the page cannot disagree.

### Unit conversion

Convert to US units on read (as the readers do now) and keep the original unit in the field when it matters (`mps`, `kt`, `mm`). Rule: a value is converted only when its unit symbol is known; an unknown unit stays null.

### The page

`/weather/stations/<id>`, `force-dynamic`, one source read (cached 5 min like the table).

- Header: name, type tag, state, elevation, "Last report 4 min ago" (greyed with the age when stale), source name and link.
- Cards by group (Temperature, Wind, Moisture and pressure, Precipitation and snow, Soil, Sun). A field the source did not send is left out, not shown blank.
- Several sensors for one measurement: show all, mark the primary one, and note when they disagree by more than a set amount.
- "About this station": sensor heights, land use, start date, notes (from the source's metadata where it has any).
- A small map pin (the site already has map components) and "Places near this station" later.
- Back goes up to Conditions through `pageTrail`.

### Ids

Keep the source's id where it is unique (`KMWN`, `SUMT`, `TANN`, `WFMS`). Saddleback gets `SDBK-SUMMIT` and `SDBK-TOP`. A test builds the full list from the configs and fails on a duplicate; if two sources ever collide, prefix the newer one (`mwo-SUMT`).

### Nothing the source sends is dropped (requirement)

A station page must show every value in the response we fetch, including ones nobody planned a section for.

1. **Catch-all by default.** Each reader turns *every* key in the response into a `StationField`. A hand-kept map only assigns known keys a label and a group. An unknown key is not skipped: it becomes a field in the `other` group, shown as "Other readings" with the source's own name and unit.
2. **Raw view.** Each page has a collapsed "Everything the source sent" section with the unedited response (JSON or CSV, formatted so it reads). If parsing ever misses something, it is still on the page.
3. **Contract test per source.** A real sample response for each source lives in the repo as a fixture. The test walks every key in the sample and fails unless it appears on the page model, either as a mapped field or under `other`. A reader that skips a key breaks the build.
4. **Development warning.** When a field falls into `other`, log its key in development so it can be given a proper label and group.

Limits: this covers what the fetched response contains. Data behind other endpoints (history, separate metadata calls, other pages) is not included unless a step adds that fetch; each source's extra endpoints are listed in section 1 so we choose them on purpose. Whiteface summit has no sample yet, so its test waits for a real response.

### What does not change

The Conditions table keeps only the core columns. The headline numbers still ignore stale readings. Place pages keep their station bindings (a separate piece of work: "no live station here" instead of a far airport).

## 3. Steps

**Status (2026-11-30): steps 1 to 4 are built.** Parsers in `src/lib/mountain-weather/station-fields/` (one per source, with a contract test and a real fixture each, in `fixtures/stations/`), `station-directory.ts` (unique ids), `station-snapshot.ts` (fetch and parse, raw responses kept), page `/weather/stations/[id]`, and the Conditions table links to it. The Whiteface summit fixture is synthetic until the feed returns. Still open: the `/weather/stations` index (decided: the Conditions table is enough), history graphs, "places near this station".

1. **Field shape and NWS adapter.** Add `StationField` and `StationSnapshot`; adapt the NWS reader's existing fields. Page for NWS stations only. Table links to the page for those.
2. **MWO and NY Mesonet.** Full field parsers with fixtures from the real feeds (the code already has small ones). Station metadata for MWO comes with the feed; for NYSM it comes from `api.nysmesonet.org/meta/geoinfo/index.php/geojson/nysm`.
3. **Saddleback and Whiteface summit.** Field parsers. Whiteface stays "not reporting" until its feed returns; the page says so plainly.
4. **Wire the table.** Station name links to `/weather/stations/<id>`; the Source column keeps the outside link.
5. **Tests and docs.** Unit tests per parser, a **contract test per source (every key in a real sample shows up on the page)**, a uniqueness test for ids, `API_DOCUMENTATION.md` for any new endpoint, update `summit-data-plan.md`.
6. Later: 24 h history graphs (both mesonets have history APIs), "places near this station", the registry view in the plan doc.

Each step is its own commit; steps 1 to 4 are one PR if it stays small, otherwise split after step 2.

## 4. Open questions

- Do we want a `/weather/stations` index page (all stations, with a map)? The Conditions table already does most of it; probably not yet.
- Do station pages show a "Not provided by this source" list so people know what is missing? Default: no, leave it off.
- How much metadata do we show? Sensor heights and land use are interesting to hikers who care about wind; start with them.
- Terms: Observatory and NY Mesonet are cleared for non-commercial use. ASRC and UVM were reported cleared. Saddleback: confirm with the resort.


## The wide Stations table (2026-11-30)

The table at `/weather/stations` now shows every comparable measurement as a column, ordered by how many stations report it (fixed in `StationsTable.tsx`, from live counts): temperature, wind, humidity, wind direction, gust, station pressure, precipitation (source's day), snow depth, solar, feels-like (as the station reports it), dew point, soil temperature and moisture, high and low (source's day), wind lull, visibility, snowfall (source's day), sea-level pressure, precipitation last hour. Station, type, source, elevation and age come first. A dash means the station did not send it. The definitions live in `station-columns.ts`; each source's keys map to columns there, and a header hint and an "About these columns" note say where sources define a measurement differently. Nothing is calculated (feels-like is only what a station reports); unit conversions only. Sorting puts blanks last in either direction.
