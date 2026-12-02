# Fishing data provenance

Every number, label, or badge on Bannquet fishing surfaces: what it is, how it is produced, upstream API, cache, and what the UI says. Verified against code on branch `lurk/fishing-data-provenance-5efb` (2026-12-01).

**Surfaced in the app:** summary at [`/fishing/data-sources`](/fishing/data-sources). Short labels use `FishingProvenance` (`src/components/fishing/FishingProvenance.tsx`).

## Legend — nature

| Nature | Meaning |
|--------|---------|
| Measured | Sensor or gage with station id and observation time |
| Forecast | Official model or prediction product |
| Calculated | Derived in Bannquet; formula named in row |
| Estimated | Interpolated or filled between sparse official points |
| Official schedule | Published government/open-data table |
| Hand-checked | Copied from agency pages with `last checked` date |

## Not on fishing surfaces (verified)

| Item | Status |
|------|--------|
| NOAA observed water level (`product=water_level`) | **NY/NJ Harbor only** — The Battery (8518750) and Sandy Hook (8531680) on saltwater + fishing map; compared to prediction at same time |
| Wave height / period | **Not used** on fishing dashboards (NWS marine text may mention seas) |
| Bite index / fishing score / rating | **None** — solunar is explicitly “for fun” |
| PR #161 median store | **Not merged** on this branch — medians still from `loadDailyMedians` → USGS NWIS stat API, `unstable_cache` 3600s |

---

## `/fishing` (hub)

| UI element | What it is | Nature | Source / API | Cache | UI label (before → after this PR) |
|------------|------------|--------|--------------|-------|-----------------------------------|
| Next tide | Next high/low from prediction table | Forecast | NOAA CO-OPS `product=predictions` `interval=hilo`, station id | 3600s `loadTides` | “Next tide” → **“Next tide (prediction)”** + provenance |
| Tides today list | Same day highs/lows | Forecast | Same | 3600s | “Tides today” → **“Tides today (predictions)”** |
| Water °F | Latest water_temperature at nearest CO-OPS sensor with data (`marine.ts` `readWater`) | Measured | NOAA `datagetter` `product=water_temperature` `date=latest` | 900s `loadWater` | “Water” with station name only → **“Water temp”** + station id, as-of, distance |
| Wind | Latest wind obs at nearest sensor (`readWind`) | Measured | NOAA `product=wind` | 900s `loadWind` | “Wind” → provenance line |
| Sunrise / sunset | Astronomical calculation | Calculated | `skyFor` / `sky.ts` sun crossings | Per request | “Sun” → **“Sunrise / sunset”** + Calculated |
| Moon phase (detail) | Moon–sun elongation buckets | Calculated | `moonPhaseName` | Per request | Shown as detail; now with Calculated |
| Solunar Major/Minor | Windows around moon transit, rise/set | Calculated | `skyFor` `windowFor` | Per request | “Solunar, for fun” + disclaimer (unchanged) |
| River flow teaser | USGS discharge cfs | Measured | USGS OGCAPI latest + priors (`usgs.ts`) | 900s gauges | No type (misleading “live”) → provenance on window |
| Verdict in teaser | `flowVerdict(flow, median, trend)` High/Normal/Low, × median, trend | Calculated | `flow-verdict.ts`; median from USGS daily p50 (`daily-stats.ts`) | Median 3600s | Verdict bare → **FLOW_VERDICT_NOTE** |
| 24h trend in verdict | Current cfs − ~24h prior | Calculated | `readings.ts` `priorValue` | In gauge fetch | Hidden in teaser |
| In season species names | Open/closed from hand-entered seasons | Hand-checked | `marine-regs.ts` `MARINE_REGS_*` | Static | List only; regs link has last checked |
| Stocking headlines | NY actual stocking rows | Official schedule | data.ny.gov `e52k-ymww` | `loadActualStocking` cache | “Month and year only” (ok) |
| Trout rules line | Date logic on NY statewide trout | Hand-checked | `trout.ts` | Static | Last checked link |
| Shore spot list | Curated access text | Hand-checked | `shore-spots.ts` | Static | Static copy |
| Card title | — | — | — | — | **“Saltwater now”** → **“Saltwater conditions”** (was misleading) |

---

## `/fishing/saltwater`

| UI element | What it is | Nature | Source | Cache | Misleading before? |
|------------|------------|--------|--------|-------|-------------------|
| Conditions metrics | Same as hub for selected station | Mixed | Same | Same | Water/wind lacked Measured + as-of |
| Harbor PORTS block | Nearest met + water-level station | Measured / Forecast | `coops-ny-harbor-measured.ts` | 900s | New on saltwater when place is in harbor range |
| Tide chart curve | NOAA 30-min predictions or cosine between highs/lows | Forecast / Estimated | `tides.ts` / `tide-curve.ts` `cosineCurve` | 3600s | Curve not labeled |
| Tide chart “Now ~X ft” | `heightAt` on curve at `Date.now()` | Calculated or Estimated | `TideChart` + `heightAt` | N/A | **“Now X ft”** implied live stage → **~** + provenance |
| Tide table | High/low predictions | Forecast | NOAA hilo | 3600s | No header → provenance above table |
| Marine alerts | NWS active alerts | Forecast | `api.weather.gov/alerts/active` | 900s | Event names only (ok) |
| Marine forecast strip | NWS zone periods | Forecast | NWS zone `/forecast` | 900s | Zone name only → provenance |
| Solunar section | Same as hub | Calculated | `sky.ts` | Per request | Partial disclaimer |
| In season table (NY) | Derived open species | Hand-checked | `marine-regs.ts` | Static | “In season now” ok with last checked |
| Eat safe NY | NYS DOH table in code | Hand-checked | `advisories.ts` | Static | Last checked |
| Eat safe GIS | Map layer rows | Official schedule / link | State GIS | Map load | “GIS advisory” |
| Coastal places | GIS features | Official schedule | Per-state loaders | Varies 6–24h | Source column on table |

**Water temp distance:** When local station lacks temp, `nearestSensor` walks catalog; UI shows miles (`sensorDetail`). Nature remains **Measured** at remote station.

---

## `/fishing/saltwater/[slug]` (shore spots)

| UI element | Nature | Source | UI |
|------------|--------|--------|-----|
| Tide station link | Hand-checked place → catalog station | `shore-spots.ts` | Link only |
| Eat safe table | Hand-checked | `advisories.ts` | Last checked |
| Map frame | Map tiles | OSM/OFM | No live fishing numbers |

---

## `/fishing/freshwater`

| UI element | Nature | Source | Cache | UI |
|------------|--------|--------|-------|-----|
| Flow (cfs) | Measured when `flowState=value` | USGS site via curated list | 900s | Value only → footnote on Rivers tab |
| Water temp | Measured or absent | USGS param 00010 | 900s | “Not measured” / “No current reading” |
| Flow vs typical (verdict) | Calculated | `flowVerdict` vs USGS daily median p50 | 3600s | “Verdict” → **“Flow vs typical”** + note |
| Stocking when | Official schedule | NY open data, ME PDF, etc. | Varies | Source column |
| GIS rows (access, regs) | Official schedule | State ArcGIS | 6–24h | Source + link only |
| Summary status w/ verdict | Calculated | Same verdict on map pin `status` | — | Map popup note added |

---

## `/fishing/[site]` (USGS gauge detail)

| UI element | Nature | Source | UI |
|------------|--------|--------|-----|
| Flow, height, temp | Measured | USGS primary series ≤48h (`CURRENT_READING_MS`) | Shown with qualifier notes |
| 24h change | Calculated | Delta vs ~24h prior observation | **“24h change”** + Calculated provenance |
| Verdict | Calculated | `flowVerdict` | **FLOW_VERDICT_NOTE** |
| Updated | Measured meta | Newest observation time | Relative + Eastern |
| Status | Measured meta | USGS approval (e.g. Provisional) | As reported |
| Air forecast | Forecast | NWS via `getWeather` | **“Air forecast”** + NWS provenance |

---

## Fishing map (`/map?basemap=fishing`)

| Layer / popup | Nature | Source | UI notes |
|---------------|--------|--------|----------|
| River / Stocking pins | Mixed | `loadFishingMapLayerData` | Popup `status` may be verdict — **popup explains** |
| `tide_station` enriched popup | Forecast + Measured temp | `buildCoopsTideDetail` | “Next tide”, “Water temp” with NOAA note |
| `harbor_met` | Measured (per product) | `coops-ny-harbor-fishing` | Robbins Reef (8530973) wind, air, pressure; Mariners Harbor (8519532) wind only |
| `harbor_water_level` | Measured + Forecast | `coops-ny-harbor-fishing` | Observed MLLW vs prediction at observation time |
| `tide_station` thin zoom | — | Catalog only | “Open NOAA for latest…” |
| `usgs_flow` extra gages | Measured | USGS OGCAPI latest-continuous | Stale if >48h; detail says so |
| State GIS features | Official schedule | ArcGIS | `fishingGisPopupModel` + sourceNote |
| Bathymetry | Static chart | NOAA (depth note) | `FishingBasemapNote` |
| Legend | — | — | No live readings |

---

## Formulas (calculated)

| Name | Formula / rule | Code |
|------|----------------|------|
| Flow verdict | `ratio = flow/median`; High if ≥1.5, Low if ≤0.67; else Normal; trend from ±2% band on 24h delta | `flow-verdict.ts` |
| Flow trend display | `formatFlowDelta(current − prior)` | `readings.ts` |
| Tide cosine curve | Half-cosine between successive H/L predictions | `tide-curve.ts` |
| Tide now height | Linear interpolation on curve points | `heightAt` |
| Solunar windows | ±60 min major, ±30 min minor around moon events | `sky.ts` |
| Celsius temp on gauge | `(°C×9/5)+32` for display | `readings.ts` `formatTemperature` |

---

## Misleading labels fixed in this PR

| Location | Issue | Fix |
|----------|-------|-----|
| Hub “Saltwater now” | Implied live bundle | Renamed “Saltwater conditions” |
| Hub/saltwater Water & Wind | No Measured / as-of | `FishingProvenance` on metrics |
| Tide “Now X ft” | Looked like observed stage | “Now ~”, Calculated/Estimated provenance |
| River verdict | Looked like USGS judgment | **Compared with typical flow for this date (USGS)** |
| Gauge 24h | Unclear | Labeled Calculated |
| Tide highs | Could read as live | “(prediction)” on labels |
| Solunar / sun | Looked like forecast data | Calculated provenance |

---

## Refresh / cache summary

| Loader | `revalidate` (seconds) |
|--------|-------------------------|
| `loadTides` | 3600 |
| `loadWater`, `loadWind`, `loadMarine` | 900 |
| `loadMountainGauges` | 900 |
| `loadDailyMedians` | 3600 |
| `loadActualStocking` / ME PDF | 3600 |
| VT waters loader | 86400 (per DASHBOARDS.md) |

---

## Could not verify in this run

- Live NOAA/USGS response timestamps on production preview (network samples not taken).
- Whether every state GIS `sourceNote` on map matches agency branding after upstream renames.
- PR #161 behavior after merge (median Postgres snapshot vs live USGS stat).