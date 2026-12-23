import { mapPool } from '@/lib/map-pool';
import { nwsApiFetch } from '@/lib/nws-api-fetch';
import { fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import { ASRC_WHITEFACE_TIMELAPSE_DEF } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import { COMPASS_CAMERA_NOT_LISTED, parseCompassCctvRef, readCompassCctvUncached } from '@/lib/mountain-weather/readers/compass-ne-cctv';
import { NYSM_NO_RECENT_IMAGES, nysmCamFromSourceId, readNysmCamUncached } from '@/lib/mountain-weather/readers/nys-mesonet-cam';
import { judgeStillResponse, type StillCheck } from '@/lib/mountain-weather/webcam-still-check';
import { imageUrlLooksLikeRealStill } from '@/lib/mountain-weather/webcam-still-probe';
import { youtubeStillUrl } from '@/lib/mountain-weather/webcam-youtube-thumb';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';
import { unstable_cache } from 'next/cache';

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

/** Whether the embed we show on Bannquet is currently expected to work. */
export type WebcamAvailabilityState = 'up' | 'down' | 'unknown';

export type WebcamAvailability = {
  state: WebcamAvailabilityState;
  /** Short machine-oriented reason (tests, debugging). */
  reason: string | null;
  checkedAt: string;
  /** Picture found while checking, for cameras whose image address changes (CamStreamer, YouTube channels, PACCSA). */
  previewUrl?: string | null;
};

const CACHE_SECONDS = 15 * 60;
/** Checking the whole catalog at once made our own requests time out. */
const CHECK_CONCURRENCY = 24;

export function youtubeVideoIdFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtube.com')) {
      if (parsed.pathname.startsWith('/embed/')) {
        const segment = parsed.pathname.split('/')[2] ?? null;
        if (!segment || segment === 'live_stream' || segment === 'videoseries') return null;
        return segment;
      }
      if (parsed.pathname === '/watch') return parsed.searchParams.get('v');
    }
    if (parsed.hostname === 'youtu.be') return parsed.pathname.slice(1) || null;
  } catch {
    return null;
  }
  return null;
}

export function youtubeLiveChannelIdFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtube.com') && parsed.pathname === '/embed/live_stream') {
      return parsed.searchParams.get('channel') || null;
    }
  } catch {
    return null;
  }
  return null;
}

/** Parse the `playabilityStatus` object from a YouTube watch page HTML blob. */
export function youtubePlayabilityFromHtml(html: string): { status: string; reason: string } | null {
  const marker = '"playabilityStatus"';
  const idx = html.indexOf(marker);
  if (idx < 0) return null;
  const start = html.indexOf('{', idx + marker.length);
  if (start < 0) return null;
  let depth = 0;
  for (let end = start; end < html.length; end += 1) {
    const ch = html[end];
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        try {
          const parsed = JSON.parse(html.slice(start, end + 1)) as { status?: string; reason?: string };
          if (!parsed.status) return null;
          return { status: parsed.status, reason: parsed.reason ?? '' };
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

export function youtubeAvailabilityFromPlayability(playability: { status: string; reason: string }): WebcamAvailabilityState {
  const { status, reason } = playability;
  const lower = reason.toLowerCase();
  if (status === 'OK') return 'up';
  if (status === 'UNPLAYABLE') return 'down';
  if (status === 'LOGIN_REQUIRED') {
    if (lower.includes('private video')) return 'down';
    if (lower.includes('not a bot') || lower.includes('confirm you')) return 'unknown';
    return 'down';
  }
  if (status === 'ERROR' || status === 'CONTENT_CHECK_REQUIRED') return 'down';
  return 'unknown';
}

/** The running video on a channel's Streams page: YouTube puts its id right after the LIVE badge. */
export function youtubeLiveVideoIdFromStreamsHtml(html: string): string | null {
  return /BADGE_STYLE_LIVE","animationActivationTargetId":"([\w-]{11})"/.exec(html)?.[1] ?? null;
}

/** YouTube often bot-blocks the watch page from servers. oEmbed still says if a video is public and embeddable. */
export function youtubeStateFromOembedStatus(status: number | null | undefined): WebcamAvailabilityState {
  if (status === 200) return 'up';
  return status === 401 || status === 403 || status === 404 ? 'down' : 'unknown';
}

async function checkYoutubeVideo(videoId: string): Promise<WebcamAvailability> {
  const checkedAt = new Date().toISOString();
  const previewUrl = youtubeStillUrl(videoId);
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const fetched = await fetchSourceBody(watchUrl, 12_000, { accept: 'text/html' });
  const playability = fetched.ok ? youtubePlayabilityFromHtml(fetched.text) : null;
  const state = playability ? youtubeAvailabilityFromPlayability(playability) : 'unknown';
  if (playability && state !== 'unknown') {
    return { state, reason: `${playability.status}:${playability.reason}`.slice(0, 200), checkedAt, previewUrl };
  }
  const oembed = await fetchSourceBody(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl)}`);
  const status = oembed.httpStatus;
  return { state: youtubeStateFromOembedStatus(status), reason: `youtube-oembed:${status ?? 'failed'}`, checkedAt, previewUrl };
}

async function checkYoutubeEmbed(embedUrl: string): Promise<WebcamAvailability> {
  const checkedAt = new Date().toISOString();
  const liveChannelId = youtubeLiveChannelIdFromUrl(embedUrl);
  if (liveChannelId) {
    const fetched = await fetchSourceBody(`https://www.youtube.com/channel/${liveChannelId}/streams`, 12_000, {
      accept: 'text/html',
    });
    if (!fetched.ok) return { state: 'unknown', reason: fetched.error, checkedAt };
    const videoId = youtubeLiveVideoIdFromStreamsHtml(fetched.text);
    if (videoId) return { state: 'up', reason: 'youtube-live-now', checkedAt, previewUrl: youtubeStillUrl(videoId) };
    // Past streams listed but none running means off air; an empty page only means YouTube did not answer us.
    const listed = fetched.text.includes('"videoId"');
    return { state: listed ? 'down' : 'unknown', reason: listed ? 'youtube-not-live' : 'youtube-no-streams', checkedAt };
  }

  const videoId = youtubeVideoIdFromUrl(embedUrl);
  if (!videoId) return { state: 'unknown', reason: 'no-youtube-id', checkedAt };
  return checkYoutubeVideo(videoId);
}

async function checkStill(url: string): Promise<StillCheck> {
  try {
    const request = (method: 'HEAD' | 'GET') =>
      nwsApiFetch(url, { method, headers: { 'User-Agent': BROWSER_UA }, cache: 'no-store' }, 8_000);
    let res = await request('HEAD');
    // Some hosts (HazeCam, HDRelay) refuse HEAD but serve the picture; only the headers are read.
    if (!res.ok && res.status !== 404 && res.status !== 410) {
      res = await request('GET');
      await res.body?.cancel();
    }
    return judgeStillResponse({
      status: res.status,
      url: res.url || url,
      contentType: res.headers.get('content-type'),
      lastModified: res.headers.get('last-modified'),
    });
  } catch (err) {
    return { state: 'unknown', reason: err instanceof Error ? err.message : String(err) };
  }
}

/** PACCSA saves each hourly picture under a new name, so the page is the only place to find the latest. */
export function paccsaStillFromHtml(html: string): string | null {
  const path = /\/sites\/default\/files\/webcam\w+\/image-[\w-]+\.jpg/.exec(html)?.[0];
  return path ? `https://www.paccsa.org${path}` : null;
}

async function checkLinkCamera(webcam: WebcamDef): Promise<WebcamAvailability> {
  const checkedAt = new Date().toISOString();
  const up: WebcamAvailability = { state: 'up', reason: 'link-only', checkedAt };
  let previewUrl: string | null = webcam.stillUrl;
  if (/\/\/www\.paccsa\.org\//.test(webcam.viewUrl)) {
    const page = await fetchSourceBody(webcam.viewUrl, 8_000, { accept: 'text/html' });
    previewUrl = page.ok ? paccsaStillFromHtml(page.text) : null;
  }
  if (!previewUrl) return up;
  const still = await checkStill(previewUrl);
  // A missing picture does not mean the operator's page is down; an offline card or months-old picture does.
  if (still.reason === 'camera-offline' || still.reason === 'stale-image') return { ...still, checkedAt };
  return { ...up, previewUrl };
}

/** True when another site's CSP allows only listed ancestors and Bannquet is not one of them. */
export function iframeBlockedByFrameAncestors(csp: string | null, siteHost = 'bannquet.com'): boolean {
  if (!csp) return false;
  const match = /frame-ancestors\s+([^;]+)/i.exec(csp);
  if (!match) return false;
  const ancestors = match[1]!.trim().split(/\s+/);
  if (ancestors.includes('*') || ancestors.includes("'self'")) return false;
  const host = siteHost.toLowerCase();
  for (const raw of ancestors) {
    const token = raw.toLowerCase().replace(/^\*\./, '');
    if (token === host || host.endsWith(`.${token}`) || token === 'localhost') return false;
  }
  return true;
}

async function checkIframeEmbed(embedUrl: string, stillUrl: string | null): Promise<WebcamAvailability> {
  const checkedAt = new Date().toISOString();
  if (/youtube\.com\/embed|youtu\.be/.test(embedUrl)) return checkYoutubeEmbed(embedUrl);

  if (/camstreamer\.com/i.test(embedUrl)) {
    try {
      const res = await fetch(embedUrl, {
        method: 'GET',
        redirect: 'follow',
        headers: { 'User-Agent': BROWSER_UA },
        cache: 'no-store',
      });
      const finalUrl = res.url || embedUrl;
      if (/youtube\.com\/embed/.test(finalUrl)) return checkYoutubeEmbed(finalUrl);
      if (!res.ok) {
        const transient = res.status >= 500;
        return { state: transient ? 'unknown' : 'down', reason: `HTTP ${res.status}`, checkedAt };
      }
      return { state: 'up', reason: null, checkedAt };
    } catch (err) {
      return { state: 'unknown', reason: err instanceof Error ? err.message : String(err), checkedAt };
    }
  }

  try {
    const res = await fetch(embedUrl, {
      method: 'GET',
      redirect: 'follow',
      headers: { 'User-Agent': BROWSER_UA },
      cache: 'no-store',
    });
    const csp = res.headers.get('content-security-policy');
    if (iframeBlockedByFrameAncestors(csp)) {
      if (stillUrl) {
        if ((await imageUrlLooksLikeRealStill(stillUrl)) || /ipcamlive\.com/i.test(stillUrl)) {
          return { state: 'up', reason: 'iframe-frame-ancestors;still-fallback', checkedAt };
        }
      }
      return { state: 'down', reason: 'frame-ancestors', checkedAt };
    }
    if (!res.ok) {
      const transient = res.status >= 500;
      return { state: transient ? 'unknown' : 'down', reason: `HTTP ${res.status}`, checkedAt };
    }
    return { state: 'up', reason: null, checkedAt };
  } catch (err) {
    return { state: 'unknown', reason: err instanceof Error ? err.message : String(err), checkedAt };
  }
}

/**
 * State for a still-image camera. "Down" hides it from place pages, so it needs a real answer from the
 * source (no recent photos, camera not listed, HTTP 4xx). Timeouts, network errors, 5xx, 408 and 429 only
 * mean our check failed, so the camera stays visible as "unknown".
 */
export function stillAvailabilityFromMedia(media: {
  status: string;
  data: { imageUrl: string } | null;
  error?: string | null;
}): WebcamAvailabilityState {
  if (media.status === 'ok' && media.data?.imageUrl) return 'up';
  const error = media.error ?? '';
  if (error === NYSM_NO_RECENT_IMAGES || error.startsWith(COMPASS_CAMERA_NOT_LISTED)) return 'down';
  const http = /HTTP (4\d\d)$/.exec(error)?.[1];
  return http && http !== '408' && http !== '429' ? 'down' : 'unknown';
}

async function checkWebcamEmbedAvailability(webcam: WebcamDef): Promise<WebcamAvailability> {
  const checkedAt = new Date().toISOString();
  if (webcam.presentation === 'link') return checkLinkCamera(webcam);
  if (webcam.presentation === 'embed-mp4') {
    const url = ASRC_WHITEFACE_TIMELAPSE_DEF.url;
    const fetched = await fetchSourceBody(url, 8_000);
    if (!fetched.ok) {
      const transient = fetched.httpStatus == null || fetched.httpStatus >= 500;
      return { state: transient ? 'unknown' : 'down', reason: fetched.error, checkedAt };
    }
    return { state: 'up', reason: null, checkedAt };
  }
  if (webcam.presentation === 'embed-image') {
    const cam = nysmCamFromSourceId(webcam.sourceId);
    if (cam) {
      const media = await readNysmCamUncached(cam.stid, cam.network);
      return {
        state: stillAvailabilityFromMedia(media),
        reason: media.error ?? null,
        checkedAt,
      };
    }
    const compass = parseCompassCctvRef(webcam.sourceId);
    if (compass) {
      const media = await readCompassCctvUncached(compass.network, compass.cameraId);
      return {
        state: stillAvailabilityFromMedia(media),
        reason: media.error ?? null,
        checkedAt,
      };
    }
    if (webcam.stillUrl) return { ...(await checkStill(webcam.stillUrl)), checkedAt };
    return { state: 'unknown', reason: 'no-ingest-source', checkedAt };
  }
  if (webcam.presentation === 'embed-iframe' && webcam.embedUrl) {
    // These players answer 200 even with no video, so ask their snapshot first.
    if (webcam.stillUrl && /brownrice\.com|wetmet\.net|ipcamlive\.com/.test(webcam.stillUrl)) {
      const still = await checkStill(webcam.stillUrl);
      if (still.state === 'down') return { ...still, checkedAt };
    }
    return checkIframeEmbed(webcam.embedUrl, webcam.stillUrl);
  }
  return { state: 'unknown', reason: 'no-embed', checkedAt };
}

export async function checkWebcamAvailability(webcam: WebcamDef): Promise<WebcamAvailability> {
  return checkWebcamEmbedAvailability(webcam);
}

async function loadAllWebcamAvailabilityUncached(): Promise<Record<string, WebcamAvailability>> {
  const { webcamsFromFiles } = await import('@/lib/mountain-weather/webcams-from-files');
  const defs = webcamsFromFiles();
  const pairs = await mapPool(
    defs,
    CHECK_CONCURRENCY,
    async (webcam) => [webcam.id, await checkWebcamEmbedAvailability(webcam)] as const,
  );
  return Object.fromEntries(pairs);
}

const loadAllWebcamAvailabilityCached = unstable_cache(
  loadAllWebcamAvailabilityUncached,
  ['webcam-availability-v5'],
  { revalidate: CACHE_SECONDS, tags: ['webcam-availability'] },
);

export async function loadWebcamAvailabilityMap(): Promise<ReadonlyMap<string, WebcamAvailability>> {
  const record = await loadAllWebcamAvailabilityCached();
  return new Map(Object.entries(record));
}

export async function loadWebcamAvailability(id: string): Promise<WebcamAvailability | null> {
  const map = await loadWebcamAvailabilityMap();
  return map.get(id) ?? null;
}

export type CameraListPartition<T extends { id: string; name: string }> = {
  /** Cameras that are up, then cameras we could not verify (network or bot checks). */
  primary: T[];
  /** Embeds we verified are not playable right now. */
  unavailable: T[];
};

export type CameraRankable = {
  previewUrl?: string | null;
  stillUrl?: string | null;
  presentation?: string;
  availability?: WebcamAvailabilityState;
};

/**
 * Display tier for webcam lists and card grids:
 * 0 = live preview available, 1 = embed without preview, 2 = link-only, 3 = unavailable.
 */
export function cameraDisplayRank(row: CameraRankable, stateOverride?: WebcamAvailabilityState): number {
  const state = stateOverride ?? row.availability ?? 'unknown';
  if (state === 'down') return 3;
  if (row.presentation === 'link') return 2;
  if (row.previewUrl || row.stillUrl) return 0;
  return 1;
}

/** Working cameras first (preview -> embed -> link-only); verified-down cameras go below. */
export function partitionCamerasForList<T extends { id: string; name: string } & CameraRankable>(
  rows: T[],
  availability: ReadonlyMap<string, WebcamAvailabilityState | WebcamAvailability>,
): CameraListPartition<T> {
  const stateFor = (id: string): WebcamAvailabilityState => {
    const entry = availability.get(id);
    if (!entry) return 'unknown';
    return typeof entry === 'string' ? entry : entry.state;
  };

  const primary: T[] = [];
  const unavailable: T[] = [];
  for (const row of rows) {
    const state = stateFor(row.id);
    if (state === 'down') unavailable.push(row);
    else primary.push(row);
  }
  const byName = (a: T, b: T) => a.name.localeCompare(b.name);
  primary.sort((a, b) => {
    const sa = stateFor(a.id);
    const sb = stateFor(b.id);
    const ra = cameraDisplayRank(a, sa);
    const rb = cameraDisplayRank(b, sb);
    if (ra !== rb) return ra - rb;
    if (sa === 'up' && sb !== 'up') return -1;
    if (sb === 'up' && sa !== 'up') return 1;
    return byName(a, b);
  });
  unavailable.sort(byName);
  return { primary, unavailable };
}

export function webcamUsesStillInsteadOfIframe(webcam: WebcamDef, availability: WebcamAvailability): boolean {
  if (webcam.presentation !== 'embed-iframe' || !webcam.stillUrl) return false;
  return availability.reason?.includes('still-fallback') === true;
}