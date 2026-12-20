import { assertUnderNextDataCacheLimit } from '@/lib/catalog/cache-limit';
import { wrapCatalogRequestCache } from '@/lib/catalog/wrap-request-cache';
import { stationDirectory } from '@/lib/mountain-weather/station-directory';
import { loadStationLocationMap } from '@/lib/mountain-weather/station-locations';
import {
  nearestCatalogStationFromItems,
  type NearestStationMatch,
} from '@/lib/catalog/nearest-station';
import type { CatalogItem } from '@/lib/catalog/types';

async function buildWeatherStationCatalogItems(): Promise<CatalogItem[]> {
  const [directory, locMap] = await Promise.all([stationDirectory(), loadStationLocationMap()]);
  const items: CatalogItem[] = [];
  for (const entry of directory) {
    if (entry.snowDepthOnly) continue;
    const loc = locMap.get(entry.id);
    if (!loc) continue;
    items.push({
      id: `weather_station:${entry.id}`,
      slug: entry.id,
      kind: 'weather_station',
      name: entry.name,
      region: null,
      state: entry.state ?? null,
      lat: loc.lat,
      lng: loc.lon,
      elevationFt: entry.elevationFt ?? loc.elevationFt ?? null,
      tags: [],
      href: `/weather/stations/${encodeURIComponent(entry.id)}`,
      mapHref: null,
      sourceId: entry.id,
      where: null,
      meta: {},
      searchText: '',
    });
  }
  assertUnderNextDataCacheLimit(items, 'catalog-nearest-weather-directory');
  return items;
}

const loadWeatherStationCatalogItemsCached = wrapCatalogRequestCache(
  'catalog-nearest-weather-directory-v1',
  buildWeatherStationCatalogItems,
  { revalidate: 3600, tags: ['catalog'] },
);

/** Located weather stations as minimal catalog rows (~367), cached across requests. */
export function loadWeatherStationCatalogItemsForNearest(): Promise<CatalogItem[]> {
  return loadWeatherStationCatalogItemsCached();
}

/** Weather nearest from station directory (not the full catalog). */
export async function nearestWeatherStationFromDirectory(
  lat: number,
  lng: number,
): Promise<NearestStationMatch | null> {
  const items = await loadWeatherStationCatalogItemsCached();
  return nearestCatalogStationFromItems(items, 'weather', lat, lng);
}