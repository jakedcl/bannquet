import { stationDirectory } from '@/lib/mountain-weather/station-directory';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { webcams } from '@/lib/mountain-weather/webcam-registry';
import { webcamPosition } from '@/lib/mountain-weather/place-webcams';
import { webcamPagePath } from '@/lib/mountain-weather/webcams';
import { mapOpenHref, type MapHubSearchItem } from '@/lib/maps/map-hub-search';

function haystack(...parts: (string | null | undefined)[]): string {
  return parts
    .filter((part) => part && part.trim())
    .join(' ')
    .toLowerCase();
}

export function loadWeatherHubSearchItems(): MapHubSearchItem[] {
  const items: MapHubSearchItem[] = [];

  for (const entry of stationDirectory()) {
    const loc = stationLocation(entry.id);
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

  for (const cam of webcams()) {
    const pos = webcamPosition(cam);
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