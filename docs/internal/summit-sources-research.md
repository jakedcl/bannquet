# Northeast summit weather sources: what is verified (2026-11-30)

Goal: real instruments on or near summits, not forecasts. Started from a ChatGPT-compiled list; every claim below was re-tested against the source. "Live" means a reading under 2 hours old when checked. Nothing here is wired into Bannquet yet.

## Verified live and open: Mount Washington Regional Mesonet (NH)

`https://xmountwashington.appspot.com/api/v2/` — public JSON, **no key**. Verified routes: `/stations` (38 stations, with coordinates, elevation, sensor heights), `/stations/latest` (latest reading for each), `/stations/{id}/latest`, `/conditions` (Observatory summit outlook text). `/openapi.json` does not exist. The docs page (`nhmesonet.org/docs`) is JavaScript-rendered, and **no data-use or attribution terms were found**. Ask Mount Washington Observatory before shipping.

Measurements seen: temperature (2 sensors), dew point, humidity, pressure, wind speed / peak / min / direction, solar, snow depth, snowfall, SWE, precipitation, soil. Readings come every 5 to 15 minutes.

Live at check time (age in minutes), highest first:

| Station | ID | Elevation | Age |
|---|---|---|---|
| Observatory Tower (Mt Washington summit) | SUMT | 6,309 ft | 1 |
| Auto Road 5300 | AR53 | 5,302 | 11 |
| Tuckerman Headwall | HEAD | 5,240 | 16 |
| Moosilauke Station | MOOS | 4,554 | 16 |
| Auto Road 4300 / 4000 | AR43 / AR40 | 4,400 / 4,088 | 16 / 11 |
| Cannon Mountain | CANN | 4,042 | 6 |
| Wildcat Summit | WILD | 3,970 | 6 |
| Cog Waumbek / Cold Springs | CWAU / CLOW | 3,806 / 3,415 | 6 / 16 |
| Auto Road 3300 | AR33 | 3,278 | 6 |
| Caps Ridge Trail | CAPS | 3,015 | 16 |
| Bretton Woods, Cog Marshfield, Auto Road 2300 | BRWD, CMAR, AR23 | 2,625 / 2,621 / 2,287 | 1 to 16 |
| Dixville Notch, Black Mountain Summit, Gunstock Summit | DIXV, BLKS, GUNS | 2,251 / 2,241 / 2,228 | 16 |

Stale at check time: **Cog Skyline (CSKY, 5,561 ft) 8.5 h; Cog 4500 (CG45, 4,429 ft) 20 h.** Re-check; may be seasonal or iced.

**Decommissioned (contradicts the ChatGPT list):** Lake in the Clouds (LAKE), Hermit Lake / Tuckerman Ravine (TUCK), Mizpah Hut (MIZP), Attitash (ATTI), Jackson Tyrol (JACK), Cog Base (CGBS). Tuckerman is covered by HEAD (Headwall) instead.

**ChatGPT ID corrections:** the NWS-catalog IDs end in `M` (`CANNM`, `WILDM`, `SUMTM`, ...), not `CANN`, `WILD`.

### What it would add to Bannquet (matched to the 90 places in `places.json`, live stations within 3 mi and 700 ft)

| Place | Station | Distance | Note |
|---|---|---|---|
| Mount Washington | SUMT | 0.02 mi | summit; today KMWN is used |
| Cannon Mountain | CANN | 0.09 mi, 38 ft below | **new real summit station** (today: Whitefield airport, 16 mi) |
| Mount Moosilauke | MOOS | 1.05 mi, 248 ft below | **new**, summit-area |
| Pinkham Notch | AR23 | 1.69 mi | better than Whitefield |
| Mount Adams | AR53 | 2.61 mi, 497 ft below | upper mountain, not summit |

Wildcat, Gunstock, Black Mountain, Caps Ridge, Dixville, Cog and Auto Road stations are not Bannquet places today (a data-only change in `config/mountain-weather/places.json` would add them).

### Trap: these are in the NWS catalog but NWS serves no data for them

`api.weather.gov/stations/CANNM` etc. are *listed* (that is how the 155 stations above 2,000 ft in the 9-state NWS catalog were found), but `/observations` returns nothing for every `*M` Mesonet ID. IEM does not carry them either. So the existing Bannquet station reader cannot get them; the Mesonet API is the only route.

## Mansfield (VT)

- `MMNV1` (3,891 ft): NWS Burlington RR2 / RRS products (already used by the Mansfield pack). Counted as the summit station today.
- **UVM04 Mt. Mansfield West (2,678 ft) and UVM06 East (2,840 ft)**: live (90 min, temperature and wind), through `api.weather.gov/stations/UVM04/observations` *and* IEM network `VTWAC`. Mid-mountain, not summit. Both appear in the NWS catalog; `COOPMMNV1` (3,950 ft) returns no observations.
- UVM FEMC publishes "Raw Mount Mansfield East / West Meteorological Data" hourly at `https://www.uvm.edu/femc/data/live` (terms not read).
- `MMSV1` "Mount Mansfield SCAN" (2,236 ft): temperature only.

## Whiteface (NY)

- `A4090` (4,662 ft): returned no observations from NWS when checked, as at the last build.
- ASRC dashboard `whiteface.asrc.albany.edu` loads summit numbers from `api.asrc.albany.edu:3000/wfmsapi/{temperatures,gust}?nsamples=N` and `:3001/wfmfs/{s_latest,p_latest}`. **Not testable from this sandbox** (non-standard ports; the tunnel closes). NWS Burlington's dashboard uses this API, so it works from a normal network. Bannquet's `asrc-whiteface-timelapse.ts` previously found it unavailable. Re-test from a real machine or from Vercel.
- `WFMB` (NYS Mesonet, at the base lodge): see the license note below.

## Other findings

- **Blue Hill (MA)** is 635 ft: a historic observatory, not a summit. Skip for a mountain page.
- **Greenville (ME), Buels Gore (`VTBLG`, 2,338 ft)** and similar VTrans / road stations are road-weather stations in gaps, not summits.
- **Cadillac `A3672`**: no NWS observations when checked. The "Maine DEP" Cadillac station and a Rainwise `RA020` (about 1,522 ft) are unconfirmed.

## Dead ends (do not rely on these)

- **IEM `VTW10` Manchester (3,780 ft) and `VTW13` Okemo (3,297 ft)** are flagged active but last reported in **2022**.
- Nearly every summit-named station in IEM's DCP networks (`MGLM3` Greylock, `KILV1` Killington, `CHSV1` Camel's Hump, `OKOV1`, `WCTN3`, `CANN3`, `PEEN6`, `SLDN6`, `NKGN6`, ...) last reported months to years ago, or never. The only live ones: `MWN` (Mount Washington ASOS), `MSWV1` Mount Snow (temperature only, 2,211 ft), `GKBN3` Gray Knob (manual COOP, temperature).
- CWOP citizen stations in the NWS catalog (`FW8716` Killington, `FW5837` West Dover) report impossible elevations (7,907 ft) and no usable data. Existing bindings already avoid them.

## Restricted or needs a key

- **NYS Mesonet** (NY): the data policy says *no redistribution, sharing or selling without a license or agreement* (media excepted). Do not use `WFMB` or any `NYSM` station in Bannquet without a written agreement (program contact is listed on `nysmesonet.org/about/data`).
- **Synoptic Data** (`api.synopticdata.com`) and **WeatherLink v2** (`api.weatherlink.com`) both return 401 without a token. Their redistribution terms were not read in full (see `summit-data-plan.md`).

## Not verified (ChatGPT claims I could not confirm)

- Saddleback has three WeatherLink stations (Summit Patrol, Top of Rangeley Express, base). Web search found a summit/top/base weather widget on `saddlebackmaine.com/mountain-report/snow--weather` and webcams, no WeatherLink feed or terms.
- Mount Ascutney (VT) hang-gliding association station; Wild Center summit weather; Maine DEP Cadillac; Sargent Mountain (planned).
- NENMO as a "unified monitoring platform": found only a grant / consortium description (UVM, Mount Washington Observatory, ASRC), no portal or API.
- Whether the Mount Washington Mesonet has an access policy, and whether any ski-resort summit station exposes a usable public feed (Killington, Sugarbush, Stowe, Jay, Sugarloaf, Saddleback: only leads).

## Suggested order

1. Ask Mount Washington Observatory about use of the Mesonet API, then add a reader (one fetch to `/stations/latest` serves every NH mountain station). Biggest gain, fully open.
2. Re-test the Whiteface ASRC endpoints from a normal network.
3. Add UVM04 / UVM06 as labeled mid-mountain Mansfield stations.
4. Research ski-resort feeds and Saddleback by contacting the resorts.
5. Leave NYS Mesonet alone unless a license is arranged.


## Whiteface and Cadillac: second pass (2026-11-30)

**Whiteface summit (ASRC).** The ASRC dashboard (`whiteface.asrc.albany.edu`, script `assets/js/activity.js`) loads the summit's numbers from `https://api.asrc.albany.edu:3000/wfmsapi` (current: `Temp_degF`, `WindChill_F`, `WS_mph`, `WindDir`, `RelHum`, `BarPress`, `DateTime`), `/wfmsapi/temperatures?nsamples=N` (min and max) and `/wfmsapi/gust?nsamples=N` (max gust). Cameras are on port 3001, timelapse on 3002. It is the real summit instrument (4,867 ft) and the site's own page uses it, but **this sandbox cannot reach ports 3000 to 3002**, so the fields are read from their code, not tested. No terms are posted: **email ASRC before using it** (contact on the dashboard). To test from a normal network, open `https://api.asrc.albany.edu:3000/wfmsapi` in a browser.
- NYS Mesonet `WFMB` is at the lodge (about 2,000 ft), not the summit, and NYS Mesonet bars redistribution.
- `research.asrc.albany.edu/observatories/whiteface/summit_met_rtmp/WFSmet.jpeg` is a picture of the summit readings (reachable), not data.

**Cadillac Mountain.**
- NWS lists `A3672` "Bar Harbor - Cadillac Mtn." at about 1,493 ft, but NWS and IEM publish no observations for it.
- **`ANPM1` Acadia National Park RAWS (about 463 ft) is live** through the NWS feed. It is in the park but not on the mountain. Added to Conditions as "Acadia National Park".
- Maine DEP lists a "Bar Harbor - Cadillac Mountain" air monitor (ozone). Its map service needs a token and no met feed was found.
- The NPS Acadia weather page links McFarland Hill (NPS air program) and Schoodic (NESCAUM) data, both low elevation. `nature.nps.gov` was not reachable from here.
- Ask the park (207-288-3338) whether the summit monitor publishes wind and temperature.

## Saddleback, Whiteface summit, Killington, UVM (2026-11-30, third pass)

- **Saddleback: built.** The resort's mountain report embeds three WeatherLink pages, listed base, top of Rangeley, summit (page order). Summit is `9a49cc37...`, Top of Rangeley is `5a07fabadf...`, Base (`e7dd8ce3...`) returns nothing. Read from `weatherlink.com/embeddablePage/getData/<id>`, live to 1 minute. The feed's `gust` is a daily high (it carries `gustAt`, hours earlier), so only temperature, feels-like and sustained wind are used. The CWOP `G4192`/`G4190` relays through NWS are about 47 minutes old and carry the same values, so they are not used. The elevations of the Saddleback stations are not known.
- **Whiteface summit (ASRC): built, waiting for the feed.** Reader `asrc-whiteface-summit.ts`. The feed was down on 2026-11-30 (their own dashboard showed blank summit numbers and "unavailable" for the camera). Field names come from the dashboard script and have never been seen with real data, and the time-stamp format is unknown, so a reading with an unreadable or future time is discarded. Check the first live reading and adjust. The NWS `A4090` entry moved to the exclusion list. Contact: Paul Casson, WFMFS site manager (on the dashboard).
- **Marble Mountain / WFMB** is the NYS Mesonet station at the field station lodge (2,016 ft), already added.
- **Killington:** the "Live On-Mountain Temperatures" block (Killington Peak 4,241 ft, K-1 Lodge 2,500 ft, Bear Mountain 3,262 ft) is server-rendered into the page. Temperature only, no time stamp, no wind, so freshness cannot be checked. It is the resort's own sensor feed as far as the markup shows, but that is not confirmed. Not built.
- **UVM FEMC live page:** Mount Mansfield East and West are the long-running mid-elevation research stations (since 1996 and 1999), hourly, almost certainly the same instruments as `UVM06`/`UVM04`, which are already on the page through NWS. The live data comes from a token-protected ajax call. Not built.

## Discovery sweep of IEM networks (2026-11-30, fourth pass)

Checked every live station in IEM's NY/NH/VT/ME/MA ASOS, AWOS, DCP and RWIS networks (`mesonet.agron.iastate.edu/api/1/currents.json?network=XX_RWIS`, one request per network; station elevations from `geojson/network/`): 373 reporting within 3 hours, 48 with temperature and wind above 1,000 ft that were not already on the page.

**Added (16, all through the NWS feed, config only):**
- **VTrans road-weather stations** (RWIS): Buels Gore (Route 17), Westfield (Route 242), Winhall (Route 11), Woodford, Mendon Mountain (Route 4), Jay (Route 105), Topsham (Route 302), Sheffield (I-91), Mount Holly (Route 103). The NWS feed serves their observations but has **no station record**, so there is no official name or elevation. Elevations are shown only where IEM and the USGS ground elevation agree within 50 ft (Westfield 2,204; Topsham 1,850); for the rest they differ by up to 300 ft, so none is shown.
- **NHDOT road-weather stations:** Lost River (Route 112, 1,827 ft) and Franconia Notch (I-93, 1,775 ft). Both elevations agree between NWS and IEM.
- **NH:** Lincoln (NEPP site, 875 ft) and Lancaster (RAWS, 898 ft).
- **Maine:** Rangeley (NEPP site, 1,771 ft), Saint Zacharie (1,800 ft), Rockwood (Pittston Farm, 1,085 ft).

**Skipped on purpose:** Lincoln Exit 33 (NWS says 896 ft, IEM 1,207 ft), Danby VT (NWS "Mt. Tabor" 668 ft vs IEM 922 ft), Soucey Hill ME (last report 23 hours old), Nulhegan VT (unclear what it is), river and reservoir gauges, and the Massachusetts Berkshires stations (North Adams airport, Hancock Rest Area): the site does not cover MA yet. `KLKP` Lake Placid and `K8B0`-style IEM ids have no NWS observations under that id.

**Not mountain stations, left out:** the western and central New York airports (Wellsville, Jamestown, Binghamton, Oneonta and so on).


## Fifth pass: resorts, Mad River Glen, UVM (2026-11-30)

**Mad River Glen: three real stations, built.** The "Current Summit Temp" and "Base Temp" on `madriverglen.com/conditions` are typed in by staff: the page says "Updated: Monday November 30, 2026 10:39 AM" and was still showing those numbers at 2:45 PM, and the numbers differed from an earlier visit, so a person changes them. **Not used.** But the resort's weather page (`/weather/`) embeds **three public Ambient Weather stations**, each live to the minute:
- "Base Area Weather" (`701991bf...`, Mad River Glen Base Box Weather), "Birdcage Weather" (`fbd46773...`), "Midstation Weather" (`2432919c...`, Mad River Glen Single Midstation Weather).
- Read from `lightning.ambientweather.net/devices?public.slug=<id>` (what the embedded widget loads; undocumented). `lastData` has temperature, feels like, humidity, wind, gust, pressure, rain, daily extremes and a UTC time stamp.
- The owner's coordinates for Base and Birdcage are identical (the base area), so the **owner-listed elevations are not trustworthy** and the table shows none; the page shows the owner's numbers labeled "not checked". The resort's page also links a manual weather blog ("General Stark's Blog") and a Weather Underground widget.

**Killington: built, temperature only.** `killington.com/mountain-report` server-renders a "Live On-Mountain Temperatures" block (`dor-sensors`): Killington Peak 4,241 ft, Bear Mountain 3,262 ft, K-1 Lodge 2,500 ft. The numbers change between visits (35/42/39 then 34/41/37), so it is a feed, not static text, but the page gives **no time stamp and no wind**, and nothing says what the instruments are. Shown with no age ("the source gives no time"), never in the headline numbers. Not confirmed with the resort.

**Sugarbush: camera only, built as camera pages.** The webcams page lists "Summit Snow Stake 3,900 ft" and "Mid Mountain Snow Stake 3,125 ft", cameras on physical snow stakes the resort reads by eye and clears around 7 AM (measured in the morning and around 1 PM). No electronic reading. The camera images come from `webcam.io` with rotating file names, so there is no stable image address to embed; the station pages link to the resort's webcams page. The conditions page's "Summit 34 °F" comes from a resort report feed (see below), not a station we could confirm.

**UVM FEMC live page: same instruments as `UVM04`/`UVM06`, confirmed.** FEMC's Mount Mansfield East slope mid-elevation station is at 44.519 N, 72.798 W and 2,878 ft; NWS `UVM06` is at 44.519 N, 72.798 W and 2,877 ft. West: FEMC 2,678 ft, NWS `UVM04` 2,678 ft. Nothing to add. (`UVM06` elevation corrected from 2,840 to 2,877 ft.)

**Other ski resorts, what their pages actually use** (loaded in a headless browser; their own data requests listed):
- **Sugarloaf, Sunday River:** `/api/weather?weatherAPI=TomorrowIOWeather&latitude=...` is the **Tomorrow.io forecast model**, not a station. The "Base 44°" on the page is modeled.
- **Attitash, Hunter, Mount Snow, Sunapee (Vail/Epic):** `cache.snow.com/api/weatherapi/GetOpenSnowWeatherForecast` and `.../GetWeatherDataForHeader`: **OpenSnow forecast** data (modeled).
- **Stratton, Sugarbush:** the conditions pages call MtnPowder's resort feed (`mtnpowder.com/feed/v3.json`) with a **per-resort access token embedded in the page script**. We did not use that token (it was not given to us), so whether those summit and mid-mountain numbers come from a sensor is **unconfirmed**. Ask the resorts.
- **Bromley, Waterville:** the ticketing widget (`bots.getskitickets.com/api/public/widget/bootstrap/...`) carries `tempF` and `windMph`; origin unknown.
- **Pico, Magic, Plattekill, Waterville:** snowmaking platform (TechnoAlpin) signatures; no public weather feed found.
- **Jay, Stowe, Okemo, Smugglers' Notch, Burke, Gore, Loon, Whiteface Ski, Mount Snow:** the page addresses tried returned 404, timed out, or are bot-blocked from this sandbox. Not conclusive.
- None of these showed up as a station in IEM's NWS/MADIS networks (fourth pass), which is where a resort station that reports to NWS would appear.

**Prospect Mountain Nordic:** removed from the list. It was an unverified lead, never confirmed to be a station.

**Cadillac:** nothing found, removed from the Conditions page (kept on the exclusion list).


## Snow depth (2026-11-30, sixth pass)

What is already flowing through stations we read:
- **NY Mesonet:** 17 of the 18 stations on the page send `snow_depth` (inches; all 0 on Nov 30). The Mesonet's separate **snow network** (21 sites such as `SNOW_TANN`, `SNOW_WFMB`) is **not available through the public data feed** (it only serves `nysm`, `etec`, `thruway` and `nyc`), but those sites sit at the same places as the standard stations we already read.
- **Mount Washington Observatory:** only Tuckerman Headwall (`HEAD`) has snow sensors: depth (1.5 in on Nov 30), season snowfall (40.2 in), daily snowfall (2.6 in) and snow water equivalent. Shown on its station page; the table uses depth.
- **NWS stations** carry no snow depth.
- **Observer reports (IEM COOP network):** 157 stations in NY/NH/VT/ME report a snow depth, 137 within 30 hours, but they are **typed in by a person once a day**. Only one had snow on Nov 30: Mount Mansfield (`MMNV1`) with 8 in, 23 hours old. Not used on Conditions (different kind of number: manual, daily). The Snow pages already show station depths from NOHRSC.

**Built:** a Snow depth column in the stations table and a `DEEPEST SNOW` headline (needs at least 5 sensor stations reporting; says "No snow" when all read zero). Sensors only, dated, fresh readings only.

## Permissions and corrections (2026-11-30)
- **Saddleback** and **Killington** both said it is fine to use their data as long as Bannquet does not make a profit (confirmed by you).
- **MtnPowder** (the report feed behind Stratton's and Sugarbush's conditions pages) is **modeled, not station data**, per the resorts. Not used. Nothing from Stratton or Sugarbush's report pages is shown.


## Observer stations (2026-11-30, built)

44 NWS cooperative observer stations (volunteers and agencies who measure by hand and report once a day, mostly around 7 AM; some only in winter) in the Adirondacks, Catskills, Greens, Whites and Maine mountains at 1,000 ft or higher, plus every Catskill one. They are listed whether or not they have reported lately: 27 had a report on Nov 30, 22 with a snow depth. One request per state to IEM's `currents.json?network=XX_COOP` carries every observer that reported recently; one that has not is absent and its row stays blank until it reports. Ids are `COOP-` plus the IEM id (Mount Mansfield's observer `COOP-MMNV1` is a different instrument from the NWS wind station `MMNV1`).

On Nov 30: Mount Mansfield summit 8 in (reported 4 PM the day before), Gray Knob 3 in, Pinkham Notch 0 in; the Hermit Lake and Harvard Cabin snowplots had not reported (likely winter-only). Shown in the stations table with a Snow depth value and an age, greyed only after a day and a half; never in the live headline numbers. A separate headline, `DEEPEST SNOW, OBSERVER REPORT`, appears when a fresh observer report shows snow.
