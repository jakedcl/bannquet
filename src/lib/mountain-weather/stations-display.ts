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
  const params = new URLSearchParams();
  if (view !== 'weather') params.set('kind', view);
  if (display === 'map') params.set('display', 'map');
  else if (display === 'cards' && view === 'cameras') params.set('display', 'cards');
  const qs = params.toString();
  return qs ? `/weather/stations?${qs}` : '/weather/stations';
}