import { webcamsForPlaceWithPoint } from '@/lib/mountain-weather/place-webcams';
import { nysmCamFromSourceId, parseNysmCamSourceId, readNysmCam } from '@/lib/mountain-weather/readers/nys-mesonet-cam';
import type { SourceTerms } from '@/lib/mountain-weather/source-types';
import { findWebcamInCatalog, webcamCatalog } from '@/lib/catalog/load-webcams.server';
import type { WebcamDef, WebcamKind, WebcamPresentation } from '@/lib/mountain-weather/webcam-def';

export type { WebcamDef, WebcamKind, WebcamPresentation };
export { webcamCatalog, findWebcamInCatalog as findWebcam };

export async function webcamsForPlace(placeId: string): Promise<WebcamDef[]> {
  return webcamsForPlaceWithPoint(placeId);
}

export async function webcamsForStation(stationId: string): Promise<WebcamDef[]> {
  const key = stationId.toUpperCase();
  const all = await webcamCatalog();
  return all.filter((w) => w.stationIds.some((id) => id.toUpperCase() === key));
}

export function webcamIsStationSiteCamera(webcam: WebcamDef, stationId: string): boolean {
  const camStation = parseNysmCamSourceId(webcam.sourceId);
  return camStation != null && camStation.toUpperCase() === stationId.toUpperCase();
}

export async function siteCamerasByStation(): Promise<Record<string, { id: string; name: string }>> {
  const out: Record<string, { id: string; name: string }> = {};
  for (const webcam of await webcamCatalog()) {
    const station = parseNysmCamSourceId(webcam.sourceId);
    if (station) out[station.toUpperCase()] = { id: webcam.id, name: webcam.name };
  }
  return out;
}

export async function standaloneWebcams(): Promise<WebcamDef[]> {
  const all = await webcamCatalog();
  return all.filter((webcam) => parseNysmCamSourceId(webcam.sourceId) == null);
}

export async function stationCameraGroups(stationId: string): Promise<Array<{ title: string; webcams: WebcamDef[] }>> {
  const all = await webcamsForStation(stationId);
  const site = all.filter((webcam) => webcamIsStationSiteCamera(webcam, stationId));
  const nearby = all.filter((webcam) => !webcamIsStationSiteCamera(webcam, stationId));
  const groups: Array<{ title: string; webcams: WebcamDef[] }> = [];
  if (site.length > 0) groups.push({ title: site.length === 1 ? 'Camera' : 'Cameras', webcams: site });
  if (nearby.length > 0) groups.push({ title: 'Nearby cameras', webcams: nearby });
  return groups;
}

export { webcamOperatorUrls, webcamPagePath } from '@/lib/mountain-weather/webcam-links';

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