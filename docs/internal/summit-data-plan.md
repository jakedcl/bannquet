# Summit and mountain data: the plan

The one document for adding real measured mountain data to Bannquet. **Updated 2026-11-30 (end of day): most of the verified sources below are now built; see section 2 and the status board.** It combines the ChatGPT research (summit stations, ski resorts, Synoptic, WeatherLink) with what was actually tested on 2026-11-30. Companion files: `summit-sources-research.md` (the station-by-station test log) and `stations-decisions.md` (what already changed on the Conditions page).

## 0. Open work board (2026-11-30, after PR #109)

Merged: #105 (station-based Conditions, `/weather` rename, alerts and forecast pages), #107 (station pages, Killington, Mad River Glen, Saddleback, snow depth), #109 (Extremes/Stations split, 44 NWS observer stations, "MW Mesonet" rename, no calculated feels-like, wide 20-column table).

### Rules the owner set (do not break)
- Name each reading for the physical station. Never attach a distant valley or airport reading to a mountain; say "nearest weather station" plainly.
- Never infer, estimate or calculate. Unit conversions only. Feels-like only when a station reports it.
- Label measured vs manual vs modeled. Modeled sources (MtnPowder, Tomorrow.io, OpenSnow) are not used.
- Everything is its own data object with relational links. Nothing "made by us". It is a data hub.
- No duplicate data, no added complexity. Same operator and same site: one station with routes (one primary route per measurement; the second route only fills gaps; never show a measurement twice). Different operators or instruments: separate stations, linked "also at this spot". Webcams are separate objects linked to stations and places.
- NWS and IEM are relays. The real operator (VTrans, NHDOT...) is the origin; Source should say the operator, with "via NWS/IEM" as the route.

### Decided for the place pages (2026-12-01)
- The Measured tab is rebuilt and renamed **Live**: linked weather stations (incl. observers and road stations), road weather from road stations, and webcams. Nothing else.
- Air quality (AirNow) moves to the **More** tab: EPA monitors in towns, an index, not weather.
- Mansfield's measured blocks become ordinary station links (after checking the RR2 report adds nothing the stations lack). The Whiteface timelapse becomes a webcam.
- Every station now has a location (`station-locations.json` from the feeds, `station-locations-hand.json` for owner-placed pins). Matching rules live in `src/lib/mountain-weather/place-stations.ts`; the review report is `docs/internal/live-tab-report.md`.

### Next, in this order
1. ~~**Location list**~~ **Done (2026-12-01).** For every station (lat, lon, elevation, source, type). Hand-placed, flagged "approximate": Whiteface summit, Saddleback x2, Killington x3, Sugarbush cameras x2. Mad River Glen Base and Birdcage share one owner-listed coordinate.
2. ~~**Rebind place pages (Measured tab).**~~ **Done (2026-12-01): the Live tab.** The Measured tab is now Live: stations at the place, or else the station closest in elevation and the nearest; observers on their own line; road weather; the Whiteface timelapse; Mansfield's RR2 summit temperature. Air quality moved to More. How it works, the rules and where to change them: `docs/internal/live-tab.md`. Per-place review: `docs/internal/live-tab-report.md`.
3. ~~**Road stations.**~~ **Done (2026-12-01): option B, New England Compass.** About 110 state road weather stations in VT, NH and ME are ordinary stations of type **Road** (`config/mountain-weather/road-stations.json`, rebuilt by `scripts/mountain-weather/build-road-stations.ts`). Source is the operator (VTrans, NHDOT, MaineDOT) with "via New England Compass" as the route. The Stations table has pavement temperature, road surface and temperature-under-pavement columns. The separate "Road weather" block on the Live tab is gone: a road station can be a pick like any other station, labeled Road. Compass was chosen over IEM because IEM has only 38 VT, 24 NH and 1 ME road stations and Compass has about 110 with pavement. **New York is still open** (see below).
4. ~~**Multi-route station model**~~ **Done for road stations, in its smallest form.** The 11 road stations we used to read through NWS keep their ids and pages; Compass is the one feed for them and NWS supplies only gust, humidity and wind direction, and only from a report within 30 minutes of Compass's. A test (`station-fields/compass.test.ts`) fails if a measurement is shown twice. Mansfield's RR2 report is still separate; it follows the same pattern when someone does it.
5. **Webcams.** `/weather/webcams` and `/weather/webcams/<id>`, own config file, links to places and stations, "Cameras at this station". Link by default, embed only where the source allows. Remove the two Sugarbush "Camera" stations from Stations. Inventory: NYS Mesonet camera viewer, Mount Washington Observatory, UAlbany, resort cams, NWS office cams, NPS, state 511 cameras.

### Open: New York road stations
NE Compass is New England only, and IEM's NY road network has 3 live stations that plot on Long Island with names that do not match their coordinates ("Albany Toll Plaza" at 40.80, -73.32). Candidates, none verified: the 511NY developer feed (needs a free key from the owner), the NYS Thruway road weather stations, NYSDOT's own system. Until one works, NY places use their NY Mesonet and NWS stations without pavement.

### New England Compass road weather
Built (2026-12-01): about 110 RWIS stations in VT, NH and ME via Compass (`road-stations.md`). NY remains open (511NY key).

### Small fixes
- ~~The forecast header calculates ("The summit is 1,670 ft higher, so expect about 6° colder").~~ **Done (2026-12-01):** elevation note names NWS grid vs place elevation only.
- ~~New England Compass road-station wind unit~~ Resolved 2026-12-01: tenths of a metre per second (matches the same stations on IEM); now converted to mph.
- ~~A bad station id returns 200 (page is noindex): make it a real 404.~~ **Done (2026-12-03):** the 2026-12-01 fix called `notFound()` in the page, but `src/app/weather/loading.tsx` starts streaming first, so the status stayed 200. `src/proxy.ts` now checks the id before rendering and answers 404. `station-page-ids.test.ts` checks every station id in the config files resolves to a page.
- ~~Rename `conditions-*` files, `StationSource` and the config to match Stations/Extremes.~~ **Done (2026-12-01):** `stations.json`, `src/lib/mountain-weather/stations.ts`, `StationSource`, `NwsStation`, `nwsStations()`.
- ~~Forecast feels-like: switch to the NWS `apparentTemperature`; audit the "live banner" comment in `src/lib/feels-like.ts` so no forecast number reads as live.~~ **Done (2026-12-01).**
- Save the permission emails (Observatory, NY Mesonet, UAlbany, Saddleback, Killington: fine for non-commercial use) in the docs; ~~add a credits page~~ **Done (2026-12-01):** station and webcam credits on `/weather/sources` (old `/weather/credits` redirects there); update `AGENTS.md`.

### Waiting on the owner
- **Resorts: Jay, Smugglers', Burke, Gore, Whiteface Ski, Loon, Stowe, Okemo.** The sandbox cannot test some of these pages. Owner offered to help: open the conditions page in Chrome, DevTools, Network, Fetch/XHR, reload, find the request with temperature and wind JSON, Copy as cURL (or paste the URL and a few lines), and note any station name or time shown. Likeliest real instruments: Jay, Smugglers', Burke, Gore, Whiteface Ski. Vail resorts use OpenSnow and Sugarloaf/Sunday River use Tomorrow.io (modeled, out).

### Parked on purpose
Massachusetts (needs research and implementation); the map layer for stations and webcams (it needs the location list); history graphs (24 to 48 h); Whiteface summit (feed down, note on its page); Cadillac (no source; park number 207-288-3338); ticker, phone layout and cold-load reliability (a UI pass later); watching which observer stations come alive this winter.

## 1. Principles

1. **Honest.** A reading is named for the place the instrument is, never for a peak it is only the nearest to. Elevation and distance are shown.
2. **Three kinds of number, always labeled:**
   - **Measured:** a physical sensor reported it, with a timestamp.
   - **Manual:** a person typed it (snow report, snow stake). Say so, and show when.
   - **Modeled:** a forecast or an elevation-adjusted guess. Never mixed into "live conditions". Many resort pages and WeatherLink JSON blobs mix these.
3. **Permission before publishing.** Readable is not the same as redistributable. Each source carries a license status, and nothing ships as "reuse-ok" without a written or documented basis. (`SourceDef.terms` already exists in `src/lib/mountain-weather/source-types.ts`; use it as the gate.)
4. **Prove it is live.** Directories lie (see section 5). A station counts only after a reading under 2 hours old was seen.
5. **No data is deleted** when a source is dropped; it is excluded (config), so it can come back.

## 2. Where Bannquet is today (2026-11-30)

- **Stations** (`/weather/stations`) shows live extremes at the top and the full table (formerly one page, Conditions, then split with Extremes) of about 100 stations, sorted by elevation, with Type, State and Source filters: NWS, the Mount Washington Observatory mesonet, the NY State Mesonet, Saddleback's WeatherLink pages and the UAlbany Whiteface summit feed. Old readings stay in the table greyed out; the headline numbers ignore them. `/weather/extremes` redirects here.
- **Every station has a page**, `/weather/stations/<id>`, that shows everything its source sends (`station-pages-plan.md`; PR #107).
- Real summit instruments now on the page: Mount Washington (Observatory tower and NWS ASOS), Cannon, Wildcat, Gunstock, Black Mountain, Mount Mansfield (wind only, from `MMNV1`), Saddleback. Whiteface summit is built but its feed was down; Cadillac has no source.
- **Place pages** (Measured tab) are unchanged: they still show the nearest station even when it is far and far below. Labeled, but still the airport-on-a-peak pattern. Not touched yet (step 6).

### Status board (every source in the ledger)

| Source | Status |
|---|---|
| Mount Washington Observatory mesonet (30 stations) | **Built.** Cleared for non-commercial use. |
| NYS Mesonet: Whiteface base lodge (`WFMB`) plus 17 Adirondack and Catskill stations | **Built.** Cleared for non-commercial use. |
| Saddleback summit and Top of Rangeley (public WeatherLink pages) | **Built.** Resort confirmed it is fine for non-commercial use. |
| UVM `UVM04` / `UVM06` (Mansfield mid-mountain) | **Built** (through NWS). |
| Acadia National Park RAWS (`ANPM1`) | **Built** (through NWS). Not on the summit. |
| 16 road-weather, NEPP and RAWS stations (VT, NH, ME) found by the IEM sweep | **Built** (through NWS). |
| Whiteface summit (UAlbany ASRC) | **Built, waiting for the feed.** Never seen with live data. Its station page says the feed has been down and will fill in if it returns. |
| Cadillac summit | **Removed from Conditions.** NWS lists `A3672` but publishes nothing; no other source found. Maine DEP's summit monitor needs a token; the park (207-288-3338) could say if it publishes wind and temperature. |
| Killington (peak 4,241 ft, Bear Mountain, K-1 Lodge) | **Built** (page scrape, temperature only). Shown without an age and never in the headline numbers. Resort confirmed it is fine for non-commercial use. |
| UVM FEMC live page | **Confirmed duplicate** of `UVM04`/`UVM06` (same coordinates and elevations). Nothing to add. |
| Prospect Mountain Nordic (LI-COR dashboards) | **Removed:** never verified as a station. |
| Mad River Glen "summit temp" (typed by staff) | **Not used:** manual, hours old. But the resort's weather page has **three real Ambient Weather stations (base, Birdcage, midstation): built.** |
| Sugarbush snow stake cameras (summit 3,900 ft, mid-mountain 3,125 ft) | **Built as camera pages** (a row and a page, no readings). |
| Other resorts (Sugarloaf, Sunday River, Attitash, Hunter, Mount Snow, Sunapee, Stratton, Sugarbush, Bromley, Waterville, ...) | **Dug into** (fifth pass in the research doc): their numbers come from forecast models (Tomorrow.io, OpenSnow, **MtnPowder, confirmed modeled**) or ticketing widgets, not stations. **Not used.** Jay, Stowe, Okemo, Smugglers', Burke, Gore, Loon, Whiteface Ski were not reachable. |
| Synoptic Data | Not started: needs a token, terms unread. Discovery only. |
| RAWS stations | **Checked:** the live ones in our area were already caught by the IEM sweep (Woodford, Lake Elmore, Lancaster, Acadia). No more found. |
| Massachusetts (Berkshires: North Adams, Hancock Rest Area, Pittsfield) | Live in IEM, but the site does not cover MA. |
| NYS Mesonet snow network | **Looked at:** not in the public feed, but co-located with stations we already read. Their snow depth is now in the table and the `DEEPEST SNOW` headline. Profiler and flux networks not looked at. |
| NWS cooperative observers (44 mountain-region stations, once a day) | **Built** as the Observer source: in the table, with their own headline line, never in the live numbers. Rows are blank until the observer reports. |

## 3. Source ledger

Status key: **LIVE+OPEN** (seen fresh, no key), **LIVE, PERMISSION** (readable but terms unclear or unofficial route), **LEAD** (not verified), **STALE/DEAD**, **RESTRICTED**.

### New Hampshire / White Mountains
| Source | What | Status |
|---|---|---|
| **Mount Washington Regional Mesonet API** (`xmountwashington.appspot.com/api/v2`) | 38 stations; about 25 live (1 to 16 min). Observatory Tower 6,309 ft, Auto Road, Tuckerman Headwall, Cog Railway, Moosilauke, **Cannon**, **Wildcat Summit**, Caps Ridge, Gunstock, Black Mtn, Dixville, Bretton Woods. Temp, wind/gust/direction, humidity, pressure, snow depth, solar. | **LIVE+OPEN**. Observatory confirmed (2026-11-30, verbally) it is fine for non-commercial use; credit them. **Built: the Conditions page reads it** (`readers/mesonet-mwo.ts`) |
| Mesonet stations also in NWS catalog (`CANNM`, `SUMTM`, ...) | Listed, but `api.weather.gov` serves **no observations** for them; IEM lacks them | Use the Mesonet API instead |
| Cog 4500 / Cog Skyline | Present, but 20 h / 8.5 h stale | Re-check |
| Lake in the Clouds, Hermit Lake, Mizpah, Attitash, Jackson Tyrol, Cog Base | **Decommissioned** (ChatGPT listed some as active) | DEAD |

### Vermont
| Source | What | Status |
|---|---|---|
| `MMNV1` Mansfield summit (via NWS RR2BTV / RRS) | Already in Bannquet's Mansfield pack | Live |
| UVM `UVM04` West 2,678 ft, `UVM06` East 2,840 ft | Mid-mountain, live via NWS API and IEM `VTWAC`. Temp, some wind | **LIVE+OPEN** (mid-mountain, not summit). **Built.** |
| UVM FEMC live page (`uvm.edu/femc/data/live`) | "Raw Mount Mansfield East/West Meteorological Data", hourly | LIVE. Same instruments as the two rows above; the live data sits behind a token. **Skipped.** |
| **Killington** (`killington.com/mountain-report`) | "Live On-Mountain Temperatures": **Killington Peak 4,241 ft**, Bear Mountain 3,262 ft, K-1 Lodge 2,500 ft. Temperature only, server-rendered in the page (`dor-sensors` block), page is `no-store`, fresh. No Pico reading found. | **LIVE, PERMISSION** (HTML scrape, provider and refresh rate unknown). **Not built; waiting on a decision.** |
| Prospect Mountain Nordic | Public LI-COR Cloud dashboards linked from the conditions page (two share links). Station elevation and API access unverified. | LEAD |
| Mad River Glen | "Current Summit Temp" in the conditions table: shows 47 °F summit / 54 °F base while the same page shows fall surface and lifts closed on Nov 30. Looks manually entered and stale. | **MANUAL / STALE** |
| Sugarbush | "Summit Snow Stake" at 3,900 ft is a camera on a physical stake. No electronic feed. | Camera only |
| IEM `VTWAC` stations `VTW10` (near Equinox, 3,780 ft) and `VTW13` (near Okemo, 3,297 ft) | Flagged active, last reported **2022** | DEAD |
| Burke, Jay, Stowe, Sugarbush, Okemo, Stratton, Mount Snow, Bromley and others | No confirmed feed | LEAD |

### New York
| Source | What | Status |
|---|---|---|
| Whiteface `A4090` (NWS) | No observations at last check. **Replaced on Conditions by the ASRC summit reader; moved to the exclusion list.** | Stale |
| ASRC summit numbers (`api.asrc.albany.edu:3000/wfmsapi/{temperatures,gust}`, `:3001/wfmfs/{s_latest,p_latest}`) | The dashboard and NWS Burlington both use it. Unreachable from this sandbox (non-standard ports). Bannquet found it down once before. | **Built (`readers/asrc-whiteface-summit.ts`); the feed was down on 2026-11-30**, so it shows under "Not reporting". Never seen with live data: first real reading must confirm the field names and the time-stamp format. Cleared for non-commercial use by ASRC. |
| NYS Mesonet (incl. `WFMB` at the Whiteface base) | Excellent coverage, but policy: **no redistribution, sharing or selling** without an agreement | ~~RESTRICTED~~ **Cleared for non-commercial use** by the Mesonet program (email, 2026-11-30); credit the New York State Mesonet. **Built** (`readers/nys-mesonet.ts`): `WFMB` plus 17 mountain-county stations. 127 standard stations exist statewide; the rest are not in mountain areas. |
| Catskill and Adirondack "summit" stations in IEM (Slide, Peekamoose, Hardenbergh, Red Hill, ...) | Last reported months to years ago, or never | DEAD |

### Maine
| Source | What | Status |
|---|---|---|
| **Saddleback**: WeatherLink public share pages for Summit and Top of Rangeley (Base page is gone, 404). JSON at `weatherlink.com/embeddablePage/getData/<id>` | Temp, feels-like, wind, gust, humidity, pressure, rain, `lastReceived` 1 min ago. Also includes WeatherLink's own **modeled** forecast (must be dropped). Wind 0 and RH 100% at 32 °F in both: could be fog or an iced sensor. | **LIVE, PERMISSION.** **Built (`readers/weatherlink-embed.ts`).** Share pages are listed base, top of Rangeley, summit in the resort's page order. The "gust" in the feed is the day's high (it carries `gustAt`), so it is not used as a current gust. |
| **CWOP `G4192` (3,999 ft) and `G4190` (3,600 ft)**, "GW4192/GW4190 RANGELEY", in the NWS catalog | Same coordinates as Saddleback; readings match the WeatherLink stations (32 °F, 100 %, 0 mph, pressure within 0.03 inHg). Very likely the **same instruments relayed through CWOP**, so they are readable through the documented NWS API already in Bannquet. Which ID is summit vs Top of Rangeley is unconfirmed. | LIVE+OPEN, but ~47 min old and identical readings on both IDs. **Not used:** the WeatherLink pages are fresher and clearly labeled. |
| Cadillac `A3672` (NWS) | No observations at last check | Stale |
| "Maine DEP Cadillac", Rainwise `RA020` | Not found / unconfirmed | LEAD |
| Sugarloaf, Sunday River, Bigelow, Katahdin | No confirmed feed | LEAD |

### Elsewhere
- **Blue Hill (MA)** is 635 ft, an observatory not a summit. Skip for a mountain page.
- **Greylock `MGLM3`, Killington `KILV1`, Camel's Hump `CHSV1` (IEM DCP):** stale or no data.
- **Road-weather stations** (VTrans Buels Gore, Westfield, Winhall, Mendon Mountain, Jay and others; NHDOT Lost River and Franconia Notch): in gaps, not summits. **Built** as "Weather station" type, named for the road, with an elevation only where two sources agree. See `summit-sources-research.md`, fourth pass.
- **PA, NJ, CT, RI:** nothing verified. CWOP entries have impossible elevations. RAWS is an untested lead.
- **Monadnock webcam readings** are from a distant airport, not the summit. Never use.

## 4. What Synoptic and WeatherLink are, and what they would give us

**Synoptic Data (formerly MesoWest).** A weather-station *aggregator*: it collects observations from hundreds of networks (agencies, universities, DOTs, private operators) and serves them through one API (`/v2/stations/metadata`, `/latest`, `/timeseries`, `/nearesttime`, `/networks`). Tested: `api.synopticdata.com` returns **401 without a token**. Its pricing page offers a free trial. Its terms page is a separate document I could not read.
- **What it gives us:** *discovery*. One regional metadata query returns every station in VT/NH/ME/NY with coordinates and elevation, including ones neither the NWS catalog nor IEM lists. It also tells us each station's owner network.
- **What it does not give us for free:** a right to redistribute its data. Assume paid or restricted until the terms are read.

**WeatherLink (Davis Instruments).** The cloud for Davis weather stations, which ski areas buy. Documented v2 API rules: you can read a station only if you own it, the owner shared it with you, or you bought a Pro / Pro+ upgrade on a public station. So the v2 API is **not** a way to read other people's stations.
- **What it gives us:** Saddleback (see ledger). The resort's own page links public "embeddable" share pages, and `embeddablePage/getData/<id>` returns JSON. It works but is not part of the documented API.
- **Better route:** many Davis stations also report to CWOP, and CWOP stations show up in the NWS catalog. Saddleback does (`G4190`, `G4192`). Always look for the same station through the documented NWS API first.

**How they compare:** Synoptic = find stations. WeatherLink = read one specific station, usually through the owner's own public page or a CWOP copy. Neither should be called from production until terms are read.

## 5. Lessons from testing (why the checklist exists)

- A directory entry means nothing. IEM listed Equinox and Okemo as active; both last reported in 2022. Nearly every summit-named station in IEM's DCP networks is stale.
- The NWS station *catalog* is not the NWS *observation feed*. All 20 Mesonet stations I tested (`CANNM`, `SUMTM`, ...) are listed with no observations.
- Resort pages mix measured, manual and modeled numbers (Mad River Glen's stale "summit temp", WeatherLink's built-in forecast).
- ChatGPT's list was about half right: wrong IDs (`CANN` vs `CANNM`), five stations listed as active that are decommissioned, Saddleback's "three stations" is two live plus a dead one, but it also led to the best finds (Mesonet API, Saddleback via CWOP).

## 6. The registry (proposed design)

Separate **where an instrument is** from **how we read it** so one mountain can have several sources without duplicating data.

- **Provider:** an organization and its terms (`MWO Mesonet`, `UVM`, `Saddleback`, `NWS/CWOP`). Fields: license status, contact, attribution text.
- **Station (physical):** id, name for display, lat/lon, elevation, tier (`summit` / `upper` / `mid` / `valley`), sensors measured, owner, mountain (optional, only if it is truly on it).
- **Access route:** how a station is read: `nws-api`, `mesonet-api`, `iem`, `html-scrape`, `weatherlink-share`. A station can have several routes; pick the most authorized.
- **Observation:** value, unit, observed time, kind (`measured` / `manual` / `modeled`), route used.

**Built so far (2026-11-30):** `station-directory.ts` is the registry of stations (one unique id each, with source, name, type, state), `station-fields/` holds one parser per source, and `station-snapshot.ts` reads a station on demand. Providers' license status is recorded in each reader's header comment and its `SourceDef.terms` (`non-commercial` was added). Not built: tier as data, several access routes per station, a license field on the station itself.

How it maps to code that exists:
- `config/mountain-weather/stations.json` is the seed (names, exclusions, summit list); extend it with provider and route.
- New readers use `cachedSourceRead` and `SourceDef` like `readNwsStationLatest`. A Mesonet reader is one fetch of `/stations/latest` shared by every NH station.
- The Conditions page already lists by station; new stations appear automatically once named.
- Tier drives wording: only `summit` is called a summit. `upper` and `mid` are labeled "upper mountain" or "mid-mountain" with elevation.

## 7. Roadmap

| # | Step | Status |
|---|---|---|
| 1 | Ask Mount Washington Observatory | **Done.** Fine while Bannquet makes no money. Keep that email. |
| 2 | Mesonet reader (Observatory) | **Done.** 30 stations on Conditions. |
| 3 | Saddleback | **Done**, through its WeatherLink pages. Email the resort to confirm. |
| 4 | Whiteface ASRC | **Built, feed down.** Confirm with the first live reading. |
| 5 | UVM04 / UVM06 | **Done.** |
| 6 | Place pages: show a station only if it is on or near the mountain; otherwise say "No live station here. Nearest: <town>, <miles>, <feet lower>" | **Not started.** The place-page Measured tab still uses the old bindings. The new directory, Mesonet and road stations make it possible to bind much better. |
| 7 | Discovery pipeline | **Partly done by hand** (IEM sweep, 2026-11-30). Synoptic part not started. Promote the throwaway scripts to `scripts/mountain-weather/` if it is repeated. |
| 8 | Resort research: Killington (decision), Prospect (LI-COR), Jay, Stowe, Sugarbush, Sugarloaf, Sunday River, Gore, Hunter, Belleayre, Loon, Waterville | **Not started** except Killington. |
| 9 | Fishing: show local weather near a river gauge from the nearest real station | **Not started.** |
| 10 | NYS Mesonet | **Done** (cleared, 18 stations). Snow, profiler and flux networks not looked at. |
| 11 | Station pages (`/weather/stations/<id>`) | **Done** (PR #107, #109). History graphs and "places near this station" not built. |
| 12 | Add Massachusetts (Berkshires) | **Parked** (owner, 2026-11-30). Site covers NY, VT, NH, ME for now. |

## 8. Discovery pipeline (the GIS idea, done honestly)

1. **Collect** every station in the Northeast from: NWS catalog (done: 155 above 2,000 ft in 9 states), IEM networks (done), Mesonet API (done), Synoptic metadata (needs a token), RAWS list.
2. **Match** to Bannquet's 90 places (`places.json`) by distance and elevation; tier by the same rule used for `station-bindings.json` (summit: within 1 mi and 500 ft).
3. **Liveness probe:** require a reading under 2 hours old and a temperature or wind value. Drop everything else (this removed nearly all IEM candidates).
4. **Dedupe** the same instrument seen through several routes (Saddleback `G4192` and WeatherLink; Mesonet `CANNM` and NWS).
5. **Owner and license:** record the owner and decide the route per station.
6. **Human check** of names and tiers before anything is shown.

The scripts used for steps 1 to 3 were throwaway; promote them to `scripts/mountain-weather/` when step 7 starts.

## 9. Ski resort checklist (from the ChatGPT list)

For each: find the platform behind the numbers (TechnoAlpin ATASSpro, DemaClenko, HKD, Doppelmayr / Leitner-Poma wind, WeatherLink, HOBO / LI-COR, WeatherSTEM, Ambient, Weather Underground, PropSnow), then check whether the same instrument reports to CWOP / NWS / MADIS (a documented, open route). Candidates:

- **VT:** Jay Peak, Pico, Sugarbush, Mount Ellen, Stratton, Bromley, Magic, Okemo, Mount Snow, Smugglers' Notch, Stowe
- **NH:** Loon, Waterville Valley, Sunapee, Ragged, Black Mountain, Pats Peak
- **ME:** Sugarloaf, Sunday River, Pleasant Mountain, Big Rock
- **NY:** Gore, Belleayre, Hunter, Windham, Plattekill, McCauley, Greek Peak, Bristol
- **MA:** Wachusett, Berkshire East, Jiminy Peak, Catamount
- **CT / NJ / PA:** Mohawk, Ski Sundown, Mountain Creek, Elk, Camelback, Blue Mountain, Seven Springs, Jack Frost

Useful non-ski data the same resorts hold (all unverified): mid-mountain temperature (inversions), lift wind sensors (exposed ridge wind), wet-bulb (snowmaking and icing), snowfall measurements, snow-stake and summit webcams.

## 10. Open questions for you

Answered: the Observatory email (done), "mid-mountain on Conditions" (yes, shown with type and elevation), NYS Mesonet (cleared).

Still open:
1. ~~Killington~~ **Decided:** shown without an age, never in the headline numbers; the resort confirmed non-commercial use.
2. **Place pages (step 6):** replace far airport readings with "no live station here" now that there are many more real stations to bind to?
3. **Massachusetts:** add the Berkshires stations (North Adams, Pittsfield, Hancock Rest Area) and the state?
4. **Synoptic trial** for discovery (step 7)? Nothing is redistributed.
5. ~~Resort emails~~ Saddleback and Killington confirmed. Stratton and Sugarbush: MtnPowder is modeled, so nothing to ask.
6. **Cadillac:** call Acadia (207-288-3338) about the summit monitor?
7. **NYS Mesonet snow network** as a source for the Snow pages: look into it?

## 11. Not verified (from ChatGPT, still open)

Mount Ascutney hang-gliding station; Wild Center summit weather; Maine DEP Cadillac; Sargent Mountain (planned); the NENMO consortium has no public portal that I could find; NYS Mesonet and Synoptic redistribution terms; Prospect's LI-COR station elevation and any API; every resort other than Killington, Saddleback, Mad River Glen, Sugarbush and Prospect; PA, NJ, CT, RI summit stations.
