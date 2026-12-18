import { nysmCamFromSourceId, parseNysmCamSourceId, readNysmCam } from '@/lib/mountain-weather/readers/nys-mesonet-cam';
import type { SourceTerms } from '@/lib/mountain-weather/source-types';
import type { WebcamDef, WebcamKind, WebcamPresentation } from '@/lib/mountain-weather/webcam-def';

export type { WebcamDef, WebcamKind, WebcamPresentation };

export function webcamIsStationSiteCamera(webcam: WebcamDef, stationId: string): boolean {
  const camStation = parseNysmCamSourceId(webcam.sourceId);
  return camStation != null && camStation.toUpperCase() === stationId.toUpperCase();
}

export { webcamIdFromPagePath, webcamOperatorUrls, webcamPagePath } from '@/lib/mountain-weather/webcam-links';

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

export function webcamMayHaveStillImage(webcam: WebcamDef): boolean {
  if (webcam.stillUrl) return true;
  return webcam.presentation === 'embed-image' && parseNysmCamSourceId(webcam.sourceId) != null;
}

export async function webcamStillImageUrl(webcam: WebcamDef): Promise<string | null> {
  if (webcam.stillUrl) return webcam.stillUrl;
  const cam = nysmCamFromSourceId(webcam.sourceId);
  if (!cam || webcam.presentation !== 'embed-image') return null;
  const media = await readNysmCam(cam.stid, cam.network);
  return media.status === 'ok' && media.data?.imageUrl ? media.data.imageUrl : null;
}

export async function webcamStillImageUrls(cams: WebcamDef[]): Promise<ReadonlyMap<string, string>> {
  const rows = await Promise.all(
    cams.map(async (webcam) => {
      const url = await webcamStillImageUrl(webcam);
      return url ? ([webcam.id, url] as const) : null;
    }),
  );
  return new Map(rows.filter((row): row is readonly [string, string] => row != null));
}