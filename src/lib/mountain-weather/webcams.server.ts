import { findWebcamInCatalog, webcamCatalog } from '@/lib/catalog/load-webcams.server';
import { webcamsForPlaceWithPoint } from '@/lib/mountain-weather/place-webcams';
import { parseNysmCamSourceId } from '@/lib/mountain-weather/readers/nys-mesonet-cam';
import { webcamIsStationSiteCamera } from '@/lib/mountain-weather/webcams';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';

export { webcamCatalog, findWebcamInCatalog as findWebcam };

export async function webcamsForPlace(placeId: string) {
  return webcamsForPlaceWithPoint(placeId);
}

export async function webcamsForStation(stationId: string) {
  const key = stationId.toUpperCase();
  const all = await webcamCatalog();
  return all.filter((w) => w.stationIds.some((id) => id.toUpperCase() === key));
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

export async function stationCameraGroups(
  stationId: string,
): Promise<Array<{ title: string; webcams: WebcamDef[] }>> {
  const all = await webcamsForStation(stationId);
  const site = all.filter((webcam) => webcamIsStationSiteCamera(webcam, stationId));
  const nearby = all.filter((webcam) => !webcamIsStationSiteCamera(webcam, stationId));
  const groups: Array<{ title: string; webcams: Awaited<ReturnType<typeof webcamsForStation>> }> = [];
  if (site.length > 0) groups.push({ title: site.length === 1 ? 'Camera' : 'Cameras', webcams: site });
  if (nearby.length > 0) groups.push({ title: 'Nearby cameras', webcams: nearby });
  return groups;
}