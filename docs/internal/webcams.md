# Webcams inventory (2026-12-01)

Bannquet treats each webcam as its own object in `config/mountain-weather/webcams.json`, linked to places and weather stations. **Ingest first** (a `sourceId` reader resolves the latest operator URL), **then embed** (`embed-image`, `embed-mp4`, `embed-iframe`), **then link**. Operator credits only on the site — no license disclaimer lines.

## In Bannquet now (`webcams.json`)

| Id | Operator | Bannquet | How |
|---|---|---|---|
| `whiteface-summit-timelapse` | UAlbany ASRC | Embed today's MP4 timelapse | `readers/asrc-whiteface-timelapse.ts` |
| `nysm-*-cam` (WFMB, NEWC, LKPL, TUPP) | NYS Mesonet | Embed latest site still (~5 min) | `readers/nys-mesonet-cam.ts` → `api.nysmesonet.org/cam/` |
| `nys-mesonet-camera-viewer` | NYS Mesonet | Embed the multi-panel looper (iframe) | Operator viewer on `operations.nysmesonet.org` |
| `mwo-*` (10 cameras + index) | Mount Washington Observatory | Embed YouTube or IPCamLive where the Observatory page does; index links | Verified embed URLs from each `/weather-cams/…` page |
| `sugarbush-*-stake` | Sugarbush Resort | Link only | Snow-stake images are not exposed as stable URLs on the resort page (webcam.io stakes load elsewhere) |
| `new-england-511-cameras` | VTrans, NHDOT, MaineDOT (511) | Link only | No stable per-camera image URL in the public 511 viewer without picking a map tile |

## Still blocked (technical only)

| Source | Why |
|---|---|
| **Sugarbush snow stakes** | Summit/mid stake JPEGs are not in the server-rendered webcams HTML; only a scenic `webcam.io` cam with redirecting `latest.jpg`. |
| **NY 511NY road cameras** | Developer API needs a free key the project does not have; no alternate $0 feed verified. |
| **Most resort webcams** (Jay, Stowe, …) | Third-party players; no stable image URL tested. |
| **NWS office webcams** | Not inventoried one-by-one; would need per-office image URL verification. |
| **UAlbany ASRC live summit stills** (ports 3001+) | Separate from timelapse; feed availability not verified. |

## Rules we follow

- A webcam is **not** a weather station (no readings on Stations).
- Label **measured** (automated camera) vs **manual** (snow stake watched by people).
- Show the **operator** as source; relays are routes, not origins.
- No API keys, no scraping tokens from page scripts, $0.

## Code map

- Config: `config/mountain-weather/webcams.json`
- Library: `src/lib/mountain-weather/webcams.ts`
- Readers: `readers/asrc-whiteface-timelapse.ts`, `readers/nys-mesonet-cam.ts`
- Pages: `/weather/webcams`, `/weather/webcams/<id>`
- Live tab: `PlaceWebcamsSection` in `src/components/mountain-weather/PlaceWebcamsSection.tsx`
- Embeds: `WebcamEmbedContent` in `src/components/weather/WebcamEmbedContent.tsx`
- URL check: `npm run check:webcam-urls`