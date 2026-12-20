import type { MountainTableRow } from '@/components/mountains/MountainsTable';
import { loadMountainBrowseRowsFromCatalog } from '@/lib/catalog/load-mountains';
import {
  loadWeatherStationCatalogItemsForNearest,
} from '@/lib/catalog/nearest-weather-directory';
import { nearestCatalogStationFromItems } from '@/lib/catalog/nearest-station';

export async function mountainTableRows(
  hikedBy: Map<string, number>,
  mine: Map<string, number>,
): Promise<MountainTableRow[]> {
  const [browseRows, weatherItems] = await Promise.all([
    loadMountainBrowseRowsFromCatalog(),
    loadWeatherStationCatalogItemsForNearest(),
  ]);
  return browseRows.map((row) => {
    const primaryPeakSlug = row.peakSlugs.length === 1 ? row.peakSlugs[0]! : null;
    let hiked = 0;
    let my = 0;
    for (const slug of row.peakSlugs) {
      hiked = Math.max(hiked, hikedBy.get(slug) ?? 0);
      my = Math.max(my, mine.get(slug) ?? 0);
    }
    return {
      ...row,
      hikedBy: hiked,
      mine: my,
      primaryPeakSlug,
      nearestWeather: nearestCatalogStationFromItems(weatherItems, 'weather', row.lat, row.lng),
    };
  });
}