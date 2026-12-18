import { nwsApiFetch } from '@/lib/nws-api-fetch';
import { parseCompassCctvRef, readCompassCctvFromSourceId } from '@/lib/mountain-weather/readers/compass-ne-cctv';
import { nysmCamFromSourceId, readNysmCam } from '@/lib/mountain-weather/readers/nys-mesonet-cam';
import type { WebcamAvailabilityState } from '@/lib/mountain-weather/webcam-availability';
import { youtubeVideoIdFromUrl } from '@/lib/mountain-weather/webcam-availability';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-registry';

const MIN_REAL_JPEG_BYTES = 8_000;
const YOUTUBE_PLACEHOLDER_MAX_BYTES = 4_500;

export function youtubeThumbnailCandidates(videoId: string): string[] {
  return [
    `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
    `https://i.ytimg.com/vi/${videoId}/sddefault.jpg`,
    `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  ];
}

export function syncWebcamPreviewImageUrl(webcam: WebcamDef): string | null {
  if (webcam.stillUrl) return webcam.stillUrl;
  const embed = webcam.embedUrl ?? '';
  const videoId = youtubeVideoIdFromUrl(embed);
  if (videoId) return youtubeThumbnailCandidates(videoId)[0] ?? null;
  const compass = parseCompassCctvRef(webcam.sourceId);
  if (compass && webcam.presentation === 'embed-image') {
    return `/api/weather/compass-cctv/snapshot?network=${encodeURIComponent(compass.network)}&id=${encodeURIComponent(compass.cameraId)}`;
  }
  return null;
}

const UA = 'Bannquet-Weather-App (admin@bannquet.com)';

async function imageHeadLooksReal(url: string, maxBytes = MIN_REAL_JPEG_BYTES): Promise<boolean> {
  try {
    const res = await nwsApiFetch(url, { method: 'HEAD', headers: { 'User-Agent': UA }, cache: 'no-store' }, 8_000);
    if (!res.ok) return false;
    const len = res.headers.get('content-length');
    if (len != null && Number(len) < maxBytes) return false;
    return true;
  } catch {
    return false;
  }
}

async function firstWorkingYouTubeThumb(videoId: string): Promise<string | null> {
  for (const thumbUrl of youtubeThumbnailCandidates(videoId)) {
    try {
      const res = await nwsApiFetch(thumbUrl, { method: 'HEAD', headers: { 'User-Agent': UA }, cache: 'no-store' }, 8_000);
      if (!res.ok) continue;
      const len = res.headers.get('content-length');
      if (len != null && Number(len) <= YOUTUBE_PLACEHOLDER_MAX_BYTES) continue;
      return thumbUrl;
    } catch {
      continue;
    }
  }
  return null;
}

/** Card and list preview URL; respects verified-down embeds and placeholder YouTube thumbs. */
export async function resolveWebcamPreviewUrl(
  webcam: WebcamDef,
  availability: WebcamAvailabilityState | null = null,
): Promise<string | null> {
  if (availability === 'down') return null;

  if (webcam.presentation === 'embed-image') {
    const nysm = nysmCamFromSourceId(webcam.sourceId);
    if (nysm) {
      const media = await readNysmCam(nysm.stid, nysm.network);
      if (media.status === 'ok' && media.data?.imageUrl) return media.data.imageUrl;
    }
    const compass = readCompassCctvFromSourceId(webcam.sourceId);
    if (compass) {
      const media = await compass;
      if (media.status === 'ok' && media.data?.imageUrl) return media.data.imageUrl;
    }
  }

  if (webcam.stillUrl) {
    // IPCamLive snapshots often reject HEAD from the server; cards still try the URL and fall back on error.
    if (availability === 'up' || availability === 'unknown' || availability === null) {
      return webcam.stillUrl;
    }
    if (await imageHeadLooksReal(webcam.stillUrl)) return webcam.stillUrl;
  }

  const videoId = youtubeVideoIdFromUrl(webcam.embedUrl ?? '');
  if (videoId) return firstWorkingYouTubeThumb(videoId);

  return null;
}

export async function loadWebcamPreviewUrlMap(
  webcams: WebcamDef[],
  availability: ReadonlyMap<string, { state: WebcamAvailabilityState }>,
): Promise<ReadonlyMap<string, string | null>> {
  const pairs = await Promise.all(
    webcams.map(async (cam) => {
      const state = availability.get(cam.id)?.state ?? null;
      const url = await resolveWebcamPreviewUrl(cam, state);
      return [cam.id, url] as const;
    }),
  );
  return new Map(pairs);
}