# Webcams inventory (2026-12-01)

Bannquet treats each webcam as its own object in `config/mountain-weather/webcams.json`, linked to places and weather stations. **Ingest first** (a `sourceId` reader resolves the latest operator URL), **then embed** (`embed-image`, `embed-mp4`, `embed-iframe`), **then link**. Operator credits only on the site — no license disclaimer lines.

## In Bannquet now (`webcams.json`)

| Id | Operator | Bannquet | How |
|---|---|---|---|
| `whiteface-summit-timelapse` | UAlbany ASRC | Embed today's MP4 timelapse | `readers/asrc-whiteface-timelapse.ts` |
| `nysm-*-cam` (WFMB, NEWC, LKPL, TUPP, plus tracked Mesonet sites and Adirondack Park cams) | NYS Mesonet | Embed latest site still (~5 min) | `readers/nys-mesonet-cam.ts` → `api.nysmesonet.org/cam/` (`nysm` or `alpine` list path) |
| `mwo-*` (10 cameras) | Mount Washington Observatory | Embed YouTube or IPCamLive where the Observatory page does | Verified embed URLs from each `/weather-cams/…` page |
| `ne511-*` (16 mountain-pass DOT cameras) | VTrans, NHDOT, MaineDOT (511) | Embed latest DOT still (~5 min) | `readers/compass-ne-cctv.ts` → NEC Compass `cctvSnapshotData` (base64 JPEG); served via `/api/weather/compass-cctv/snapshot` |
| `sugarbush-*` (15 cameras) | Sugarbush Resort | Embed YouTube or CamStreamer like the resort webcams page | One Bannquet page per camera on `/mountain/webcams`; Parks View omitted (private YouTube) |

## Still blocked (technical only)

| Source | Why |
|---|---|
| **NY 511NY road cameras** | Developer API needs a key the project will not get (Jake, 2026-12-07); no alternate $0 feed verified. |
| **Most resort webcams** (Jay, Stowe, …) | Third-party players; no stable image URL tested. |
| **NWS office webcams** | Not inventoried one-by-one; would need per-office image URL verification. |
| **UAlbany ASRC live summit stills** (ports 3001+) | Separate from timelapse; feed availability not verified. |

## Rules we follow

- A webcam is **not** a weather station (no readings on Stations).
- **Station pages never say a camera is "at this station" unless it is.** A NYS Mesonet site camera (`sourceId` `nysm-cam:<STID>` matching the station) gets a card titled "Camera"; every other camera tied to the station is under "Nearby cameras" (`stationCameraGroups` in `webcams.ts`). Station pages list only cameras whose `stationIds` include that station. A camera that sits on the station has to name that station.
- Label **measured** (automated camera) vs **manual** (snow stake watched by people).
- Show the **operator** as source; relays are routes, not origins.
- No API keys, no scraping tokens from page scripts, $0.

## Linking webcams to places

Each place page's Live tab calls `webcamsForPlace(placeId)`. Linking is **hybrid**:

1. **Explicit** — `placeIds` on each webcam in `config/mountain-weather/webcams.json` always include that webcam on those places (listed first). These are never dropped for a cap.
2. **Linked stations** — A place also gets any webcam whose `stationIds` include a station that place shows on its Live tab (the same stations `LiveStationsSection` lists). Duplicates of `placeIds` matches are dropped. `excludePlaceIds` still blocks a cam. These count as explicit links: they come after `placeIds` and before distance matches, and they are never dropped for the cap.
3. **Dynamic** — For other places, `place-webcams.ts` may add pinned webcams within about **25 km** (no elevation cap), aligned with the explicit `placeIds` distance ceiling. Summits show explicit and linked-station cams plus up to **`8 − that count`** dynamic matches (explicit and station links win when the cap bites). Bases and towns add the **single nearest** dynamic match. At-place matches use the same **1 mi / 500 ft** rule as Live-tab stations and do not hide other nearby cams.
4. **Overrides** — Optional `excludePlaceIds` blocks a linked-station or dynamic match. `dynamic: false` skips distance matching (hub viewers, link-only stakes, index pages).

Run `npm run report:place-webcams` for explicit / dynamic / final per place. Run `npm run audit:webcam-places` for webcams still missing any place link and why. Explicit `placeIds` in config may reach **25 km** from the cam pin (or a hand `lat`/`lon` in `webcams.json`); auto dynamic links use the same **25 km** radius in `place-webcams.ts`. Statewide hub viewers stay unlinked via `dynamic: false`. Pinned CAMNET views, including the metro sites, use the same 25 km place match as other cameras. Mountain place pages, freshwater gauge pages, and saltwater spot/station pages all use the shared `readPointWebcams` resolver. `place-webcams.test.ts` checks that every webcam in `webcams-for-place.snapshot.json` remains linked (superset); `webcam-place-audit.test.ts` guards the rest of the catalog against mountain plus fishing place anchors.

Verified coordinates for cameras added in the Northeast expansion live in `config/mountain-weather/webcam-unpinned-pins.json` (merged into `webcams.json` via `node scripts/mountain-weather/apply-webcam-unpinned-pins.mjs`).

## Code map

- Config: `config/mountain-weather/webcams.json`
- Library: `src/lib/mountain-weather/webcams.ts`, `src/lib/mountain-weather/place-webcams.ts`
- Readers: `readers/asrc-whiteface-timelapse.ts`, `readers/nys-mesonet-cam.ts`, `readers/compass-ne-cctv.ts`
- Card previews: `src/lib/mountain-weather/webcam-preview.ts` (Mesonet/Compass ingest URLs, validated YouTube thumbs, no placeholder hqdefault tiles). Place-page cards use `webcamCardStillUrl`: the operator still, else the YouTube still, else the picture the check found, with no server request. The card plays the live embed only when there is no still
- Stations **Cameras** map: one pin per standalone camera row (`standaloneWebcams()`); Sugarbush lift pins use coordinates published on the resort webcams page plus small offsets where lifts share an area.
- Pages: `/weather/webcams`, `/weather/webcams/<id>`. List and card views rank any camera with a picture first, including a link-only camera that has a still or preview (`cameraDisplayRank`).
- Live tab: `PlaceWebcamsSection` in `src/components/mountain-weather/PlaceWebcamsSection.tsx`
- Embeds: `WebcamEmbedContent` in `src/components/weather/WebcamEmbedContent.tsx`
- Availability: `src/lib/mountain-weather/webcam-availability.server.ts` (15-minute cache; YouTube watch-page playability, iframe CSP, CamStreamer redirects, NYS Mesonet stills, Whiteface timelapse HEAD; YouTube oEmbed when the watch page is bot-blocked; a channel's Streams page for its running video). The check list is `catalog_webcams`, not `webcams.json`. At most 24 checks run at once. A still camera is `down` (hidden on place pages) only when its source says so (no recent photos, not listed, HTTP 4xx); a timeout or server error is `unknown` and the camera stays. Pictures that answer 200 are also `down` when they are over 3 days old or are the host's "offline" card (`webcam-still-check.ts`). Run it on every camera with `npx tsx scripts/mountain-weather/check-webcam-availability.ts`
- URL check: `npm run check:webcam-urls`

## Permanent still addresses

Save these in `stillUrl`, never the address the player loads (it changes when the stream restarts):

| Host | Still |
|---|---|
| IPCamLive | `https://g1.ipcamlive.com/player/snapshot.php?alias=<alias>` |
| Brownrice | `https://player.brownrice.com/snapshot/<embed name>` |
| WetMet | `https://api.wetmet.net/widgets/image/frame.php?format=image.jpg&type=image&uid=<uid>` (or `ruc=<CAMERA>`) |
| YouTube | none needed; built from the video id |
| CamStreamer, YouTube channel embeds, PACCSA | none; the check finds the current picture (`previewUrl`) |

No picture available (2026-12-23): Butternut (rtsp.me), NorthernChateau (blocks hotlinking), The Wild Center, ECHO, Tyrol, Squam, Outpost 40, Mountain Creek, McFarland Hill.

## Northeast expansion (2026-12-18)

The catalog now includes a first batch of individual public camera endpoints
from the Northeast research: 111 operator-published web players, 15 direct
images, and 18 individual external links. The original 55 records are unchanged
(including Sugarbush; compare the deployed/other branch before adding more).
The Cameras table also lists additional operator pages and camera directories
from `webcam-source-links.json` (73 links, not counted as physical cameras).

- New video players are click-to-load on multi-camera place pages and load on the selected camera detail page. The original source link is always
  available; no restreaming or server-side video capture.
- Direct source images have lazy thumbnails and manual refresh on the camera
  page. An image loading does not establish when it was taken.
- The new feeds were found on public camera pages, not verified to play on the
  Bannquet domain. Current upstream availability, seasonal schedule and image
  freshness remain unknown unless the operator supplies them.
- `catalogOnly: true` identifies individual cameras deliberately listed outside
  the curated place/station catalog. They have no invented locations. A camera
  with a known related place can have an explicit place link without a physical
  pin. The eight NorthernChateau camera positions and elevations were taken
  from the individual operator pages; these retain map pins without requiring
  a nearby curated mountain.
- Multi-camera pages are directory links, not fake cameras. Do not duplicate
  syndications across operators (in particular Moosehead/Split Rock and MWO).
- Next: test players on the preview origin, verify static image freshness and
  coordinates, inspect the remaining directory sources, then add more individual
  cameras and provider snapshots. Do not generate presumed live YouTube
  thumbnails or snapshot URLs without confirming they work.

Provider examples: Brownrice's published iframe pattern
(https://support.brownrice.com/content/6/225/en/what-is-the-embed-code-for-my-webcam.html);
IPCamLive's documented snapshot option (https://web.ipcamlive.com/faqs).


### Browser verification (2026-12-18, follow-up)

- PR #321 is merged. On its actual Vercel preview, Attitash Base and Blue Mountain Camera 1 played video with nonzero dimensions and advancing playback. The Brownrice players for Hunter (4), Stowe (4), Mount Snow (4), Okemo (4) and Attitash (3) initialized in a browser. Player initialization is not proof of continuous live playback.
- Captured 18 stable Brownrice `cam-images/*.jpg` poster URLs directly from those rendered players; excluded Stowe's archived snow-stake timelapse poster and the Blue Mountain branded player placeholders. 17 of the 18 URLs also loaded directly as images; Hunter Summit did not verify (its player-supplied poster remains a candidate with a fallback). They are previews, not timestamped observations.
- 14 of 15 imported direct stills loaded: all eight Old Forge feeds, McCauley PTZ, both Ragged feeds, Camel's Hump, Katahdin and Sugarloaf Quad. NEOC's night-sky image failed on Bannquet and the operator page; replaced it with the operator's published YouTube iframe. Its direct top-level YouTube test returned error 153 (missing embed referrer), so actual third-party playback remains unverified. The operator page remains available.
- All three Bear Creek player embeds triggered provider alerts and failed Video.js initialization on the preview; the base player also failed on the production origin. Seven Springs North Face Summit showed a provider alert on preview. Downgraded these four to source links. Other Seven Springs players remain candidates, not confirmed streams.
- Mountain Creek's operator names a specific Upper Horizon/Vernon Peak camera, so it now has an individual NJ link record in addition to the directory link. No verified raw player or camera coordinates were exposed.
- Next: validate new poster URLs in the deployed catalog, test remaining player families and exact camera locations. Do not assume that every stream sharing a provider works.

### Second verification pass (2026-12-18)

- Added 24 player-published Brownrice posters (Wildcat, Sunapee, Jack Frost/Big Boulder, Hidden Valley, Roundtop, Liberty and Whitetail), six IPCamLive poster snapshots that loaded directly, and Gore's HDRelay still (loaded in the player). Brownrice posters are candidates, not individually verified live observations. Excluded expired/signed Butternut posters and generic WetMet branding.
- All three remaining Seven Springs embeds had provider alerts; retained source links instead. Loon Peak's embedded live player and NEOC's embedded dark-sky player initialized with playback controls on the preview; not a guarantee of uptime.
- Added 13 individual timestamped image views from seven CAMNET locations, all loaded in the operator gallery: https://origin.hazecam.net/allsites.aspx. Paired views may be halves of a panorama, not separate physical cameras. Added the working Jordan Pond still from the [NPS camera page](https://www.nps.gov/media/webcam/view.htm?id=A483238F-BAE9-C9E2-BE362FE8240C5E7F), and a link to the seasonal [McFarland Hill camera/archive](https://www.nps.gov/AirWebCams/acad). No promise of year-round availability or reuse rights.
- Five CAMNET views pinned at three documented camera sites (site-level, not lens-level precision): [Blue Hill Observatory](https://bluehill.org/climate-weather/webcams/) ([site coordinates](https://shop.bluehill.org/products/blue-hill-observatory-coordinates-long-sleeve-tee)), [Brigantine refuge monitoring site](https://www.state.nj.us/dep/airmon/pdf/nj-network-plan-2022.pdf#page=13) ([site coordinates](https://dep.nj.gov/wp-content/uploads/airmon/network-assessment/nj-network-assessment-2025.pdf#page=33)), and [Kennett Middle School in Conway](https://kennettms.ss12.sharpschool.com/k_m_s_weather) ([camera coordinates, rounded](https://www.environmentalprotectionnetwork.org/wp-content/uploads/2020/07/REDUCED_CATF_EDF_NRDC_Earthjustice_EPN_NPCA_et_al_Comments_PM_NAAQS.pdf#page=131)). Conway looks toward Mount Washington; do not pin it on the summit. Other unconfirmed locations remain unpinned.
- The catalog, station thumbnails and camera/place pages display **LINK ONLY** when presentation is explicitly external-link-only. A temporary preview failure or a video-only camera is not permanently link-only.
- Total registry: 215 camera/view records. Next: verify remaining individual players, preview availability and camera locations, and investigate remaining directories.
