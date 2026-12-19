import { conditionsTabHref, webcamsHubHref } from '@/lib/conditions/hub-paths';
import { legacyDirectoryToPlacesHub } from '@/lib/places-index-redirect';
import { parseStationsDisplayMode } from '@/lib/mountain-weather/stations-display';
import { parseStationsView } from '@/lib/mountain-weather/water-stations';

function first(raw: string | string[] | undefined): string | undefined {
  return Array.isArray(raw) ? raw[0] : raw;
}

export function stationsDirectoryRedirect(
  raw: Record<string, string | string[] | undefined>,
): string {
  const kind = first(raw.kind);
  const view = parseStationsView(kind);
  const display = parseStationsDisplayMode(raw.display, view);
  if (view === 'cameras' || kind === 'cameras') {
    return webcamsHubHref(display === 'cards' ? 'cards' : display === 'map' ? 'map' : 'list');
  }
  const extra: Record<string, string | undefined> = {};
  if (view !== 'weather') extra.kind = view;
  if (display === 'map') extra.display = 'map';
  else if (display === 'cards') extra.display = 'cards';
  return conditionsTabHref('stations', extra);
}

export function peaksDirectoryRedirect(
  raw: Record<string, string | string[] | undefined>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (value == null) continue;
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
    else params.set(key, value);
  }
  return legacyDirectoryToPlacesHub('mountains', params);
}

export function fishingBoardRedirect(
  board: 'freshwater' | 'saltwater',
  raw: Record<string, string | string[] | undefined>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (value == null) continue;
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
    else params.set(key, value);
  }
  return legacyDirectoryToPlacesHub(board, params);
}