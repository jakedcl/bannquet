import { readAscrWhitefaceTimelapse } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import type { AscrWhitefaceTimelapse } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import { readCompassCctvFromSourceId } from '@/lib/mountain-weather/readers/compass-ne-cctv';
import type { CompassCctvStill } from '@/lib/mountain-weather/readers/compass-ne-cctv';
import { nysmCamFromSourceId, readNysmCam } from '@/lib/mountain-weather/readers/nys-mesonet-cam';
import type { NysmCamStill } from '@/lib/mountain-weather/readers/nys-mesonet-cam';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import { findWebcamInCatalog } from '@/lib/catalog/load-webcams.server';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';
import { loadWebcamAvailability } from '@/lib/mountain-weather/webcam-availability.server';
import type { WebcamAvailability } from '@/lib/mountain-weather/webcam-availability';

export type WebcamEmbedMedia = SourceResult<AscrWhitefaceTimelapse | NysmCamStill | CompassCctvStill> | null;

export function webcamNeedsIngestMedia(webcam: WebcamDef): boolean {
  return webcam.presentation === 'embed-mp4' || webcam.presentation === 'embed-image';
}

export async function loadWebcamEmbedMedia(webcam: WebcamDef): Promise<WebcamEmbedMedia> {
  if (webcam.sourceId === 'uasrc-whiteface-timelapse' && webcam.presentation === 'embed-mp4') {
    return readAscrWhitefaceTimelapse();
  }
  const cam = nysmCamFromSourceId(webcam.sourceId);
  if (cam && webcam.presentation === 'embed-image') return readNysmCam(cam.stid, cam.network);
  const compass = readCompassCctvFromSourceId(webcam.sourceId);
  if (compass && webcam.presentation === 'embed-image') return compass;
  return null;
}

export type WebcamSidebarEmbedPayload = {
  webcam: WebcamDef;
  media: WebcamEmbedMedia;
  availability: WebcamAvailability;
};

export async function loadWebcamSidebarEmbed(webcamId: string): Promise<WebcamSidebarEmbedPayload | null> {
  const webcam = await findWebcamInCatalog(webcamId);
  if (!webcam) return null;
  const [availabilityRow, media] = await Promise.all([
    loadWebcamAvailability(webcamId),
    webcamNeedsIngestMedia(webcam) ? loadWebcamEmbedMedia(webcam) : Promise.resolve(null),
  ]);
  return {
    webcam,
    media,
    availability:
      availabilityRow ??
      ({ state: 'unknown', reason: null, checkedAt: new Date().toISOString() } satisfies WebcamAvailability),
  };
}