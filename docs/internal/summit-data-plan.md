# Summit and mountain data: the plan

The one document for adding real measured mountain data to Bannquet. It combines the ChatGPT research (summit stations, ski resorts, Synoptic, WeatherLink) with what was actually tested on 2026-11-30. Companion files: `summit-sources-research.md` (the station-by-station test log) and `conditions-decisions.md` (what already changed on the Conditions page).

## 1. Principles

1. **Honest.** A reading is named for the place the instrument is, never for a peak it is only the nearest to. Elevation and distance are shown.
2. **Three kinds of number, always labeled:**
   - **Measured:** a physical sensor reported it, with a timestamp.
   - **Manual:** a person typed it (snow report, snow stake). Say so, and show when.
   - **Modeled:** a forecast or an elevation-adjusted guess. Never mixed into "live conditions". Many resort pages and WeatherLink JSON blobs mix these.
3. **Permission before publishing.** Readable is not the same as redistributable. Each source carries a license status, and nothing ships as "reuse-ok" without a written or documented basis. (`SourceDef.terms` already exists in `src/lib/mountain-weather/source-types.ts`; use it as the gate.)
4. **Prove it is live.** Directories lie (see section 5). A station counts only after a reading under 2 hours old was seen.
5. **No data is deleted** when a source is dropped; it is excluded (config), so it can come back.

## 2. Where Bannquet is today

- Conditions and the ticker read **33 NWS stations**, named by place (PR #105). Four are real summit stations: Whiteface `A4090`, Mount Washington `KMWN`, Cadillac `A3672`, Mansfield `MMNV1`. At last check only Mount Washington returned data.
- All station readings come from one provider (`api.weather.gov/stations/<ID>/observations`). Nothing cross-checks a station.
- Place pages (Measured tab) still show the nearest station even when it is far and far below (e.g. Cannon Mountain reads Whitefield airport, 16 mi). Not changed yet.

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
| UVM `UVM04` West 2,678 ft, `UVM06` East 2,840 ft | Mid-mountain, live via NWS API and IEM `VTWAC`. Temp, some wind | **LIVE+OPEN** (mid-mountain, not summit) |
| UVM FEMC live page (`uvm.edu/femc/data/live`) | "Raw Mount Mansfield East/West Meteorological Data", hourly | LIVE; terms not read |
| **Killington** (`killington.com/mountain-report`) | "Live On-Mountain Temperatures": **Killington Peak 4,241 ft**, Bear Mountain 3,262 ft, K-1 Lodge 2,500 ft. Temperature only, server-rendered in the page (`dor-sensors` block), page is `no-store`, fresh. No Pico reading found. | **LIVE, PERMISSION** (HTML scrape, provider and refresh rate unknown) |
| Prospect Mountain Nordic | Public LI-COR Cloud dashboards linked from the conditions page (two share links). Station elevation and API access unverified. | LEAD |
| Mad River Glen | "Current Summit Temp" in the conditions table: shows 47 °F summit / 54 °F base while the same page shows fall surface and lifts closed on Nov 30. Looks manually entered and stale. | **MANUAL / STALE** |
| Sugarbush | "Summit Snow Stake" at 3,900 ft is a camera on a physical stake. No electronic feed. | Camera only |
| IEM `VTWAC` stations `VTW10` (near Equinox, 3,780 ft) and `VTW13` (near Okemo, 3,297 ft) | Flagged active, last reported **2022** | DEAD |
| Burke, Jay, Stowe, Sugarbush, Okemo, Stratton, Mount Snow, Bromley and others | No confirmed feed | LEAD |

### New York
| Source | What | Status |
|---|---|---|
| Whiteface `A4090` (NWS) | No observations at last check | Stale |
| ASRC summit numbers (`api.asrc.albany.edu:3000/wfmsapi/{temperatures,gust}`, `:3001/wfmfs/{s_latest,p_latest}`) | The dashboard and NWS Burlington both use it. Unreachable from this sandbox (non-standard ports). Bannquet found it down once before. | **LEAD: re-test from a normal network** |
| NYS Mesonet (incl. `WFMB` at the Whiteface base) | Excellent coverage, but policy: **no redistribution, sharing or selling** without an agreement | **RESTRICTED** |
| Catskill and Adirondack "summit" stations in IEM (Slide, Peekamoose, Hardenbergh, Red Hill, ...) | Last reported months to years ago, or never | DEAD |

### Maine
| Source | What | Status |
|---|---|---|
| **Saddleback**: WeatherLink public share pages for Summit and Top of Rangeley (Base page is gone, 404). JSON at `weatherlink.com/embeddablePage/getData/<id>` | Temp, feels-like, wind, gust, humidity, pressure, rain, `lastReceived` 1 min ago. Also includes WeatherLink's own **modeled** forecast (must be dropped). Wind 0 and RH 100% at 32 °F in both: could be fog or an iced sensor. | **LIVE, PERMISSION** (endpoint is undocumented) |
| **CWOP `G4192` (3,999 ft) and `G4190` (3,600 ft)**, "GW4192/GW4190 RANGELEY", in the NWS catalog | Same coordinates as Saddleback; readings match the WeatherLink stations (32 °F, 100 %, 0 mph, pressure within 0.03 inHg). Very likely the **same instruments relayed through CWOP**, so they are readable through the documented NWS API already in Bannquet. Which ID is summit vs Top of Rangeley is unconfirmed. | **LIVE+OPEN, verify mapping with resort** |
| Cadillac `A3672` (NWS) | No observations at last check | Stale |
| "Maine DEP Cadillac", Rainwise `RA020` | Not found / unconfirmed | LEAD |
| Sugarloaf, Sunday River, Bigelow, Katahdin | No confirmed feed | LEAD |

### Elsewhere
- **Blue Hill (MA)** is 635 ft, an observatory not a summit. Skip for a mountain page.
- **Greylock `MGLM3`, Killington `KILV1`, Camel's Hump `CHSV1` (IEM DCP):** stale or no data.
- **Road-weather stations** (VTrans `VTBLG` Buels Gore 2,338 ft, etc.): in gaps, not summits.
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

How it maps to code that exists:
- `config/mountain-weather/conditions-stations.json` is the seed (names, exclusions, summit list); extend it with provider and route.
- New readers use `cachedSourceRead` and `SourceDef` like `readNwsStationLatest`. A Mesonet reader is one fetch of `/stations/latest` shared by every NH station.
- The Conditions page already lists by station; new stations appear automatically once named.
- Tier drives wording: only `summit` is called a summit. `upper` and `mid` are labeled "upper mountain" or "mid-mountain" with elevation.

## 7. Roadmap

| # | Step | Blocked by | Gain |
|---|---|---|---|
| 1 | ~~Ask Mount Washington Observatory~~ Done: fine while Bannquet makes no money. Keep that email. | You | Unlocked step 2 |
| 2 | **Mesonet reader**: add Observatory Tower, Cannon, Moosilauke, Wildcat, Auto Road, Cog, Caps Ridge, Gunstock, Black Mtn, Dixville. Add these as named stations on Conditions | Step 1 | About 20 new real stations; real summit data for Washington, Cannon, Moosilauke |
| 3 | **Saddleback via NWS**: add `G4192` and `G4190` as named stations ("Saddleback summit", "Top of Rangeley") after confirming which is which with the resort | Resort contact | A real Maine summit |
| 4 | Re-test Whiteface ASRC endpoints from a normal network or Vercel | A normal network | Whiteface summit numbers |
| 5 | UVM04 / UVM06 as labeled mid-mountain Mansfield stations | None | Mansfield below the summit |
| 6 | Place pages: show a station only if it is on or near the mountain; otherwise say "No live station here. Nearest: <town>, <miles>, <feet lower>" | Decision | Removes the airport-on-a-peak problem |
| 7 | **Discovery pipeline** (see section 8) | A Synoptic token (trial) | Finds stations nobody listed |
| 8 | Resort research: contact or inspect Killington (HTML scrape needs permission), Prospect (LI-COR), Jay, Stowe, Sugarbush, Sugarloaf, Sunday River, Gore, Hunter, Belleayre, Loon, Waterville | Permissions | Peak-level temperatures at ski mountains |
| 9 | Fishing: show local weather near a river gauge from the nearest real station | Fishing redesign | Fishing |
| 10 | NYS Mesonet: only with a written agreement | Agreement | Adirondack and Catskill coverage |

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

1. Are you willing to email Mount Washington Observatory about the Mesonet API (step 1)? It gates the biggest gain.
2. Killington's temperatures are visible but only by reading the web page. Do we ask permission, or skip scraped resort pages entirely?
3. Do you want "mid-mountain" (UVM04/06, Auto Road 4300 and below) shown on Conditions, or only summits?
4. Start the Synoptic free trial to run discovery (step 7)? It is discovery only; we would not redistribute its data.
5. Place pages (step 6): replace airport readings with "no live station here" now, or after the Mesonet reader ships?

## 11. Not verified (from ChatGPT, still open)

Mount Ascutney hang-gliding station; Wild Center summit weather; Maine DEP Cadillac; Sargent Mountain (planned); the NENMO consortium has no public portal that I could find; NYS Mesonet and Synoptic redistribution terms; Prospect's LI-COR station elevation and any API; every resort other than Killington, Saddleback, Mad River Glen, Sugarbush and Prospect; PA, NJ, CT, RI summit stations.
