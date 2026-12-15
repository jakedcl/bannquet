import { redirect } from 'next/navigation';
import { MAP_PRESET_QUERY_PARAM, type MapPresetId } from '@/lib/maps/map-presets';

/** Old `/map/<type>` routes → `/map` with the matching preset and the same query string. */
export function redirectLegacyMapRoute(
  preset: MapPresetId,
  params: Record<string, string | string[] | undefined>,
): never {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value == null || value === '') continue;
    if (Array.isArray(value)) {
      if (value[0]) search.set(key, value[0]);
    } else {
      search.set(key, value);
    }
  }
  search.set(MAP_PRESET_QUERY_PARAM, preset);
  const query = search.toString();
  redirect(query ? `/map?${query}` : '/map');
}