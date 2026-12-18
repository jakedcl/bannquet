import { webcamsForPlaceWithPoint } from '@/lib/mountain-weather/place-webcams';
import { nysmCamFromSourceId, parseNysmCamSourceId, readNysmCam } from '@/lib/mountain-weather/readers/nys-mesonet-cam';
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

/**
 * True when this is the station's own site camera: a NYS Mesonet camera is mounted at its Mesonet station, and its
 * sourceId names that station. Every other camera tied to a station is a view from nearby (a summit, a ski area,
 * a railway stop), so station pages call those "Nearby cameras", not cameras at the station.
 */
export function webcamIsStationSiteCamera(webcam: WebcamDef, stationId: string): boolean {
  const camStation = parseNysmCamSourceId(webcam.sourceId);
  return camStation != null && camStation.toUpperCase() === stationId.toUpperCase();
}

/**
 * Station id (upper case) to the camera mounted at that station. Those cameras are shown inside their station's row,
 * so the Cameras list leaves them out and each camera appears once.
 */
export function siteCamerasByStation(): Record<string, { id: string; name: string }> {
  const out: Record<string, { id: string; name: string }> = {};
  for (const webcam of webcams()) {
    const station = parseNysmCamSourceId(webcam.sourceId);
    if (station) out[station.toUpperCase()] = { id: webcam.id, name: webcam.name };
  }
  return out;
}

/** Cameras that are their own row in the Stations list: every camera except a station's own site camera. */
export function standaloneWebcams(): WebcamDef[] {
  return webcams().filter((webcam) => parseNysmCamSourceId(webcam.sourceId) == null);
}

/** Station-page camera cards: the station's own site cameras first, then the nearby ones, each with an honest heading. */
export function stationCameraGroups(stationId: string): Array<{ title: string; webcams: WebcamDef[] }> {
  const all = webcamsForStation(stationId);
  const site = all.filter((webcam) => webcamIsStationSiteCamera(webcam, stationId));
  const nearby = all.filter((webcam) => !webcamIsStationSiteCamera(webcam, stationId));
  const groups: Array<{ title: string; webcams: WebcamDef[] }> = [];
  if (site.length > 0) groups.push({ title: site.length === 1 ? 'Camera' : 'Cameras', webcams: site });
  if (nearby.length > 0) groups.push({ title: 'Nearby cameras', webcams: nearby });
  return groups;
}

export function webcamPagePath(id: string): string {
  return `/weather/webcams/${encodeURIComponent(id)}`;
}

export function webcamIdFromPagePath(href: string | null | undefined): string | null {
  if (!href) return null;
  const match = /^\/weather\/webcams\/([^/?#]+)/.exec(href);
  return match ? decodeURIComponent(match[1]!) : null;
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
  const cam = nysmCamFromSourceId(webcam.sourceId);
  if (!cam || webcam.presentation !== 'embed-image') return null;
  const media = await readNysmCam(cam.stid, cam.network);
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
