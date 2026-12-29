import { mapPool } from '@/lib/map-pool';
import { nwsApiFetch } from '@/lib/nws-api-fetch';
import { parseCompassCctvRef, readCompassCctvFromSourceId } from '@/lib/mountain-weather/readers/compass-ne-cctv';
import { nysmCamFromSourceId, readNysmCam } from '@/lib/mountain-weather/readers/nys-mesonet-cam';
import type { WebcamAvailabilityState } from '@/lib/mountain-weather/webcam-availability';
import { youtubeVideoIdFromUrl } from '@/lib/mountain-weather/webcam-availability';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-registry';
import { firstWorkingYouTubeThumb, youtubeStillUrl, youtubeThumbnailCandidates } from '@/lib/mountain-weather/webcam-youtube-thumb';

export { youtubeThumbnailCandidates } from '@/lib/mountain-weather/webcam-youtube-thumb';

const MIN_REAL_JPEG_BYTES = 8_000;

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

/** Picture for a small place-page card, with no server request of its own. */
export function webcamCardStillUrl(webcam: WebcamDef, foundUrl: string | null = null): string | null {
  if (webcam.stillUrl) return webcam.stillUrl;
  const videoId = youtubeVideoIdFromUrl(webcam.embedUrl ?? '');
  return videoId ? youtubeStillUrl(videoId) : foundUrl;
}

type WebcamCardRow = {
  webcam: WebcamDef;
  media: { status: string; data: object | null } | null;
  availability: { previewUrl?: string | null } | null;
};

/** Cameras with something to show (still, video or live player) come first; the rest get a card with a placeholder tile. */
export function splitWebcamsByPicture<T extends WebcamCardRow>(rows: T[]): { cards: T[]; links: T[] } {
  const hasPicture = ({ webcam, media, availability }: T) => {
    const data = media && media.status !== 'error' ? media.data : null;
    if (data && ('mp4Url' in data || 'imageUrl' in data)) return true;
    if (webcam.presentation === 'embed-iframe' && webcam.embedUrl && !webcam.onDemand) return true;
    return webcamCardStillUrl(webcam, availability?.previewUrl) != null;
  };
  return { cards: rows.filter(hasPicture), links: rows.filter((row) => !hasPicture(row)) };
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

/** Card and list preview URL; respects verified-down embeds and placeholder YouTube thumbs. */
export async function resolveWebcamPreviewUrl(
  webcam: WebcamDef,
  availability: WebcamAvailabilityState | null = null,
  foundUrl: string | null = null,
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

  return foundUrl;
}

export async function loadWebcamPreviewUrlMap(
  webcams: WebcamDef[],
  availability: ReadonlyMap<string, { state: WebcamAvailabilityState; previewUrl?: string | null }>,
): Promise<ReadonlyMap<string, string | null>> {
  const pairs = await mapPool(webcams, 24, async (cam) => {
    const found = availability.get(cam.id);
    const url = await resolveWebcamPreviewUrl(cam, found?.state ?? null, found?.previewUrl ?? null);
    return [cam.id, url] as const;
  });
  return new Map(pairs);
}