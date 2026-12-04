import { webcamsForPlaceWithPoint } from '@/lib/mountain-weather/place-webcams';
import { parseNysmCamSourceId, readNysmCam } from '@/lib/mountain-weather/readers/nys-mesonet-cam';
import type { SourceTerms } from '@/lib/mountain-weather/source-types';
import { findWebcam, webcams, type WebcamDef, type WebcamKind, type WebcamPresentation } from '@/lib/mountain-weather/webcam-registry';

export type { WebcamDef, WebcamKind, WebcamPresentation };
export { findWebcam, webcams };

export function webcamsForPlace(placeId: string): WebcamDef[] {
  return webcamsForPlaceWithPoint(placeId);
}

export function webcamsForStation(stationId: string): WebcamDef[] {
  const key = stationId.toUpperCase();
  return webcams().filter((w) => w.stationIds.some((id) => id.toUpperCase() === key));
}

export function webcamPagePath(id: string): string {
  return `/weather/webcams/${encodeURIComponent(id)}`;
}

/** Operator view and embed URLs from webcams.json (used by check-webcam-urls.mjs). */
export function webcamOperatorUrls(): Array<{ id: string; role: 'view' | 'embed'; url: string }> {
  return webcams().flatMap((webcam) => {
    const rows: Array<{ id: string; role: 'view' | 'embed'; url: string }> = [
      { id: webcam.id, role: 'view', url: webcam.viewUrl },
    ];
    if (webcam.embedUrl) rows.push({ id: webcam.id, role: 'embed', url: webcam.embedUrl });
    return rows;
  });
}

/** Plain label for terms badges on webcam pages. */
export function webcamTermsLabel(terms: SourceTerms): string {
  switch (terms) {
    case 'reuse-ok':
      return 'Reuse ok';
    case 'non-commercial':
      return 'Non-commercial';
    case 'link-only':
      return 'Link only';
    case 'ask-first':
      return 'Ask first';
    case 'key-needed':
      return 'Key needed';
    default:
      return terms;
  }
}

/** True when this camera can supply a latest still (config stillUrl or a NYS Mesonet cam). */
export function webcamMayHaveStillImage(webcam: WebcamDef): boolean {
  if (webcam.stillUrl) return true;
  return webcam.presentation === 'embed-image' && parseNysmCamSourceId(webcam.sourceId) != null;
}

/** Latest still URL when the camera has one; otherwise null (use a placeholder). */
export async function webcamStillImageUrl(webcam: WebcamDef): Promise<string | null> {
  if (webcam.stillUrl) return webcam.stillUrl;
  const stid = parseNysmCamSourceId(webcam.sourceId);
  if (!stid || webcam.presentation !== 'embed-image') return null;
  const media = await readNysmCam(stid);
  return media.status === 'ok' && media.data?.imageUrl ? media.data.imageUrl : null;
}

/** Still URLs keyed by webcam id; cameras without a still are omitted. */
export async function webcamStillImageUrls(cams: WebcamDef[]): Promise<ReadonlyMap<string, string>> {
  const rows = await Promise.all(
    cams.map(async (webcam) => {
      const url = await webcamStillImageUrl(webcam);
      return url ? ([webcam.id, url] as const) : null;
    }),
  );
  return new Map(rows.filter((row): row is readonly [string, string] => row != null));
}
