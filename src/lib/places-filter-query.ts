import { isPlaceStateCode } from '@/lib/places-regions';

/** Builds `?state=&region=&kind=&view=` for Places list/map links (client-safe). */
export function buildPlacesFilterQuery(
  state: string,
  region: string,
  kind: string,
  extra: Record<string, string>,
): string {
  const params = new URLSearchParams();
  if (state !== 'all' && isPlaceStateCode(state)) params.set('state', state);
  if (region !== 'all') params.set('region', region);
  if (kind !== 'all') params.set('kind', kind);
  for (const [key, value] of Object.entries(extra)) params.set(key, value);
  const q = params.toString();
  return q ? `?${q}` : '';
}