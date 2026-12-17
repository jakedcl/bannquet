import { MAP_TYPE_BY_ID } from './map-types';

/** The maps that take a spot from the link. Both open at a spot from `?lat=&lng=&zoom=`. */
export type SpotMap = 'weather' | 'fishing' | 'community' | 'backcountry';

/** Which map a thing belongs on: Water things on the fishing map, Land and Both on the weather map. */
export function spotMapFor(where: 'Land' | 'Water' | 'Both'): SpotMap {
  return where === 'Water' ? 'fishing' : 'weather';
}

/** A link that opens `map` centred on a point, or null when the point is missing or not a real coordinate. */
export function mapSpotHref(map: SpotMap, lat: number | null | undefined, lng: number | null | undefined, zoom = 12): string | null {
  if (lat == null || lng == null || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  const query = new URLSearchParams({ lat: lat.toFixed(5), lng: lng.toFixed(5), zoom: String(zoom) });
  return `${MAP_TYPE_BY_ID[map].href}?${query.toString()}`;
}
