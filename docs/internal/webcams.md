# Webcams inventory and terms (2026-12-01)

Bannquet treats each webcam as its own object in `config/mountain-weather/webcams.json`, linked to places and weather stations. **Link by default; embed only where the operator clearly allows it.** Jake's permission emails for weather data are in his mail; they are not saved in the repo yet. This doc records what we found on the public web for **camera images and pages**.

## In Bannquet now (`webcams.json`)

| Id | Operator | Bannquet | Terms finding |
|---|---|---|---|
| `whiteface-summit-timelapse` | UAlbany ASRC | Embed today's MP4 timelapse; linked to WFMS and four Adirondack place pages | Non-commercial reuse cleared for ASRC weather products (email, 2026-11-30). Timelapse file is served from `research.asrc.albany.edu`; numeric summit feeds on other ports were down when checked. |
| `sugarbush-summit-stake` | Sugarbush Resort | Link to resort webcams page | No separate terms found. Images are on `webcam.io` with rotating file names (no stable embed URL). Snow-stake cameras are **manual** (resort reads the stake by eye). |
| `sugarbush-mid-stake` | Sugarbush Resort | Link only | Same as summit stake. |
| `nys-mesonet-camera-viewer` | NYS Mesonet | Link to Mesonet camera looper | Weather **data** cleared for non-commercial use (email, 2026-11-30). Site terms ([Data Information](https://www.nysmesonet.org/about/data)): copyrighted material; **no text or graphics copied without written consent**; personal viewing on the site is free. Bannquet links only, does not embed or hotlink images. |
| `mwo-webcam-index` + ten `mwo-*` cameras | Mount Washington Observatory | [Webcam index](https://mountwashington.org/webcams/) (200); each stream under `/weather-cams/…` (verified 200 Dec 2026). Summit conditions: `/weather/current-summit-conditions/` (200). **Not** `/weather/todays-summit-conditions/` (404). | Non-commercial clearance (verbal, 2026-11-30). Link only. Names and blurbs copied from the Observatory webcam listing and camera pages. Partner cams credit the host named on the page (resort, Cog Railway). |
| `new-england-511-cameras` | New England Compass (VTrans, NHDOT, MaineDOT) | Link to New England 511 | Road **data** already read for stations; **no permission ask** for Compass yet (`summit-data-plan.md`). Camera viewer has no separate terms read; link only. |

## Inventoried, not in Bannquet (open for Jake)

| Source | What it is | Terms finding |
|---|---|---|
| **UAlbany ASRC** live stills (ports 3001+) | Summit still images alongside WFMS weather | Same operator as timelapse; embed of stills not verified; dashboard link already on More tab. |
| **NYS Mesonet** per-station stills in the looper | Hundreds of site cameras | Redistribution of graphics prohibited without consent (see policy PDF). Embedding a hotlinked JPEG would be redistribution; needs explicit OK or stays link-only. |
| **Resort webcams** (Jay, Smugglers', Burke, Gore, Loon, Stowe, Okemo, Killington, Mad River Glen, etc.) | Mostly vendor players (e.g. Snow Report, Arlo) | Not tested one-by-one. Sugarbush stakes are in config as links. Others: **ask Jake** before adding; many use third-party hosts with unknown terms. |
| **NWS office webcams** (e.g. Burlington `#basin`, Gray `#summit`) | Forecaster-maintained images | [weather.gov disclaimer](https://www.weather.gov/disclaimer): NWS HTML in the public domain for lawful use without implying endorsement; **third-party radar/satellite imagery** on those pages is not NWS-owned. Each office cam should be checked before embed. |
| **National Park Service** (e.g. Acadia) | Park webcams | Federal public information; [NPS disclaimer](https://www.nps.gov/aboutus/disclaimer.htm) — generally link-friendly; **embed of live streams not verified** here. |
| **NY 511NY** road cameras | State DOT viewer | Developer feed needs a free API key (open in summit-data-plan). **Terms for redistribution not read.** |
| **Mount Washington Observatory** YouTube / fixed embeds | Iframes on third-party pages | Not verified against Observatory written terms; Bannquet uses link-only `/weather-cams/` pages. |

## Rules we follow

- A webcam is **not** a weather station (no readings on Stations).
- Label **measured** (automated camera) vs **manual** (snow stake watched by people).
- Show the **operator** as source; relays (511, resort pages) are routes, not origins.
- No API keys, no scraping tokens from page scripts, $0.

## Code map

- Config: `config/mountain-weather/webcams.json`
- Library: `src/lib/mountain-weather/webcams.ts`
- Pages: `/weather/webcams`, `/weather/webcams/<id>`
- Live tab: `PlaceWebcamsSection` in `src/components/mountain-weather/PlaceWebcamsSection.tsx`
- Station page: "Cameras at this station" in `StationView.tsx`
- Whiteface timelapse fetch: `readers/asrc-whiteface-timelapse.ts` (only for `embed-mp4` webcams)