import { fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import { ASRC_WHITEFACE_TIMELAPSE_DEF } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import { parseCompassCctvRef, readCompassCctvUncached } from '@/lib/mountain-weather/readers/compass-ne-cctv';
import { nysmCamFromSourceId, readNysmCamUncached } from '@/lib/mountain-weather/readers/nys-mesonet-cam';
import { imageUrlLooksLikeRealStill } from '@/lib/mountain-weather/webcam-still-probe';
import { youtubeHasPublicThumbnail } from '@/lib/mountain-weather/webcam-youtube-thumb';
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
};

const CACHE_SECONDS = 15 * 60;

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

function youtubeCanonicalVideoIdFromHtml(html: string): string | null {
  const match = /<link\s+rel="canonical"\s+href="([^"]+)"/i.exec(html);
  return match?.[1] ? youtubeVideoIdFromUrl(match[1]) : null;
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

function isYoutubeBotBlock(playability: { status: string; reason: string }): boolean {
  const lower = playability.reason.toLowerCase();
  return (
    playability.status === 'LOGIN_REQUIRED' &&
    (lower.includes('not a bot') || lower.includes('confirm you'))
  );
}

async function checkYoutubeEmbed(embedUrl: string): Promise<WebcamAvailability> {
  const checkedAt = new Date().toISOString();
  const liveChannelId = youtubeLiveChannelIdFromUrl(embedUrl);
  if (liveChannelId) {
    const liveUrl = `https://www.youtube.com/channel/${liveChannelId}/live`;
    const fetched = await fetchSourceBody(liveUrl, 12_000, { accept: 'text/html' });
    if (!fetched.ok) {
      const transient = fetched.httpStatus == null || fetched.httpStatus >= 500;
      return { state: transient ? 'unknown' : 'down', reason: fetched.error, checkedAt };
    }
    const playability = youtubePlayabilityFromHtml(fetched.text);
    if (!playability) return { state: 'unknown', reason: 'no-live-playability', checkedAt };
    const reasonText = `${playability.status}:${playability.reason}`.slice(0, 200);
    let state = youtubeAvailabilityFromPlayability(playability);
    if (state === 'unknown' && isYoutubeBotBlock(playability)) {
      const canonicalVideoId = youtubeCanonicalVideoIdFromHtml(fetched.text);
      if (canonicalVideoId && (await youtubeHasPublicThumbnail(canonicalVideoId))) {
        state = 'up';
        return { state, reason: `youtube-bot-check;thumb-ok`, checkedAt };
      }
    }
    return { state, reason: reasonText, checkedAt };
  }

  let videoId = youtubeVideoIdFromUrl(embedUrl);
  if (!videoId) {
    const head = await fetchSourceBody(embedUrl, 8_000);
    if (!head.ok) {
      const transient = head.httpStatus == null || head.httpStatus >= 500;
      return { state: transient ? 'unknown' : 'down', reason: head.error, checkedAt };
    }
    if (head.sourceUrl) videoId = youtubeVideoIdFromUrl(head.sourceUrl);
  }
  if (!videoId) return { state: 'unknown', reason: 'no-youtube-id', checkedAt };

  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const fetched = await fetchSourceBody(watchUrl, 12_000, { accept: 'text/html' });
  if (!fetched.ok) {
    const transient = fetched.httpStatus == null || fetched.httpStatus >= 500;
    return { state: transient ? 'unknown' : 'down', reason: fetched.error, checkedAt };
  }
  const playability = youtubePlayabilityFromHtml(fetched.text);
  if (!playability) return { state: 'unknown', reason: 'no-playability', checkedAt };
  const reasonText = `${playability.status}:${playability.reason}`.slice(0, 200);
  let state = youtubeAvailabilityFromPlayability(playability);
  if (state === 'unknown' && isYoutubeBotBlock(playability) && (await youtubeHasPublicThumbnail(videoId))) {
    state = 'up';
    return { state, reason: `youtube-bot-check;thumb-ok`, checkedAt };
  }
  return { state, reason: reasonText, checkedAt };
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

async function checkWebcamEmbedAvailability(webcam: WebcamDef): Promise<WebcamAvailability> {
  const checkedAt = new Date().toISOString();
  if (webcam.presentation === 'link') {
    return { state: 'up', reason: 'link-only', checkedAt };
  }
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
        state: media.status === 'ok' && media.data?.imageUrl ? 'up' : media.status === 'error' ? 'down' : 'unknown',
        reason: media.error ?? null,
        checkedAt,
      };
    }
    const compass = parseCompassCctvRef(webcam.sourceId);
    if (compass) {
      const media = await readCompassCctvUncached(compass.network, compass.cameraId);
      return {
        state: media.status === 'ok' && media.data?.imageUrl ? 'up' : media.status === 'error' ? 'down' : 'unknown',
        reason: media.error ?? null,
        checkedAt,
      };
    }
    return { state: 'unknown', reason: 'no-ingest-source', checkedAt };
  }
  if (webcam.presentation === 'embed-iframe' && webcam.embedUrl) {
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
  const pairs = await Promise.all(
    defs.map(async (webcam) => [webcam.id, await checkWebcamEmbedAvailability(webcam)] as const),
  );
  return Object.fromEntries(pairs);
}

const loadAllWebcamAvailabilityCached = unstable_cache(
  loadAllWebcamAvailabilityUncached,
  ['webcam-availability-v4'],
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