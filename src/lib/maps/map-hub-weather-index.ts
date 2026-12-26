import { buildStationDirectoryFromConfigs } from '@/lib/mountain-weather/station-directory-build';
import { stationLocationFromFiles } from '@/lib/mountain-weather/place-stations-from-files';
import { stationDirectory } from '@/lib/mountain-weather/station-directory';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { webcamCatalog } from '@/lib/catalog/load-webcams.server';
import { webcamsFromFiles } from '@/lib/mountain-weather/webcams-from-files';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';
import { webcamPosition } from '@/lib/mountain-weather/place-webcams';
import { webcamPagePath } from '@/lib/mountain-weather/webcams';
import { mapOpenHref, type MapHubSearchItem } from '@/lib/maps/map-hub-search';

function haystack(...parts: (string | null | undefined)[]): string {
  return parts
    .filter((part) => part && part.trim())
    .join(' ')
    .toLowerCase();
}

function webcamPositionFromConfig(cam: WebcamDef) {
  if (cam.lat != null && cam.lon != null) {
    return { lat: cam.lat, lon: cam.lon };
  }
  for (const stationId of cam.stationIds) {
    const loc = stationLocationFromFiles(stationId);
    if (loc) return { lat: loc.lat, lon: loc.lon };
  }
  return null;
}

/** Config / seed scripts only — no Postgres catalog blobs. */
export function loadWeatherHubSearchItemsFromFiles(): MapHubSearchItem[] {
  const items: MapHubSearchItem[] = [];

  for (const entry of buildStationDirectoryFromConfigs()) {
    const loc = stationLocationFromFiles(entry.id);
    if (!loc) continue;
    items.push({
      id: entry.id,
      group: 'weather_station',
      title: entry.name,
      subtitle: [entry.tag, entry.source].filter(Boolean).join(' · ') || null,
      href: `/weather/stations/${encodeURIComponent(entry.id)}`,
      mapHref: mapOpenHref('weather', loc.lat, loc.lon),
      search: haystack(entry.name, entry.id, entry.tag, entry.source, 'station', 'weather'),
    });
  }

  for (const cam of webcamsFromFiles()) {
    const pos = webcamPositionFromConfig(cam);
    if (!pos) continue;
    const href = webcamPagePath(cam.id);
    items.push({
      id: cam.id,
      group: 'weather_webcam',
      title: cam.name,
      subtitle: cam.state || cam.operator,
      href,
      mapHref: mapOpenHref('weather', pos.lat, pos.lon),
      search: haystack(cam.name, cam.id, cam.state, cam.operator, 'webcam', 'weather'),
    });
  }

  return items;
}

export async function loadWeatherHubSearchItems(): Promise<MapHubSearchItem[]> {
  const items: MapHubSearchItem[] = [];

  for (const entry of await stationDirectory()) {
    const loc = await stationLocation(entry.id);
    if (!loc) continue;
    items.push({
      id: entry.id,
      group: 'weather_station',
      title: entry.name,
      subtitle: [entry.tag, entry.source].filter(Boolean).join(' · ') || null,
      href: `/weather/stations/${encodeURIComponent(entry.id)}`,
      mapHref: mapOpenHref('weather', loc.lat, loc.lon),
      search: haystack(entry.name, entry.id, entry.tag, entry.source, 'station', 'weather'),
    });
  }

  for (const cam of await webcamCatalog()) {
    const pos = await webcamPosition(cam);
    if (!pos) continue;
    const href = webcamPagePath(cam.id);
    items.push({
      id: cam.id,
      group: 'weather_webcam',
      title: cam.name,
      subtitle: cam.state || cam.operator,
      href,
      mapHref: mapOpenHref('weather', pos.lat, pos.lon),
      search: haystack(cam.name, cam.id, cam.state, cam.operator, 'webcam', 'weather'),
      stillUrl: cam.stillUrl,
    });
  }

  return items;
}