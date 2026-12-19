import { stationsHubHref } from '@/lib/conditions/hub-paths';
import type { StationsView } from '@/lib/mountain-weather/water-stations';

/** How the Stations page shows the active kind (list is default). */
export type StationsDisplayMode = 'list' | 'cards' | 'map';

export function parseStationsDisplayMode(
  value: string | string[] | undefined,
  stationsView: StationsView,
): StationsDisplayMode {
  const first = Array.isArray(value) ? value[0] : value;
  if (first === 'map') return 'map';
  if (first === 'cards' && stationsView === 'cameras') return 'cards';
  return 'list';
}

export function stationsPageHref(view: StationsView, display: StationsDisplayMode): string {
  return stationsHubHref(view, display);
}