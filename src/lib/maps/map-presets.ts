import type { MapTypeId } from '@/lib/maps/map-types';
import { mapLayerRegistryLegendRowIds } from '@/lib/maps/registry';
import { defaultBackcountryMapLegendRows } from '@/lib/maps/backcountry-map-legend';
import { defaultFishingMapLegendRows } from '@/lib/maps/fishing-map-legend';
import { defaultCommunityMapLegendRows } from '@/lib/maps/community-map-legend';
import { buildWeatherLegendSections } from '@/lib/maps/weather-map-legend';
import { defaultWeatherControls } from '@/lib/maps/objects/weather-controls';
import type { MapObject } from '@/lib/maps/objects/types';

/** Quick layer sets on the one map page (backcountry → Hike). */
export const MAP_PRESET_IDS = ['hike', 'fish', 'weather', 'community'] as const;
export type MapPresetId = (typeof MAP_PRESET_IDS)[number];

export const MAP_PRESET_QUERY_PARAM = 'preset';

export function isMapPresetId(value: string): value is MapPresetId {
  return (MAP_PRESET_IDS as readonly string[]).includes(value);
}

export function mapPresetLabel(id: MapPresetId): string {
  switch (id) {
    case 'hike':
      return 'Hike';
    case 'fish':
      return 'Fish';
    case 'weather':
      return 'Weather';
    case 'community':
      return 'Community';
  }
}

export function mapPresetToMapType(id: MapPresetId): MapTypeId {
  return id === 'hike' ? 'backcountry' : id === 'fish' ? 'fishing' : id;
}

export function mapTypeToPreset(mapId: MapTypeId): MapPresetId {
  if (mapId === 'backcountry') return 'hike';
  if (mapId === 'fishing') return 'fish';
  return mapId;
}

/** Registry legend row ids that belong to one old map's legend UI. */
export function legendRowIdsForMap(mapId: MapTypeId): Set<string> {
  return new Set(mapLayerRegistryLegendRowIds(mapId));
}

/** Row ids that would be checked on an old map with factory defaults. */
export function presetDefaultCheckedIds(preset: MapPresetId, communityObjects: MapObject[] = []): Set<string> {
  const mapId = mapPresetToMapType(preset);
  if (mapId === 'backcountry') {
    return new Set(defaultBackcountryMapLegendRows().filter((row) => row.checked).map((row) => row.id));
  }
  if (mapId === 'fishing') {
    return new Set(defaultFishingMapLegendRows().filter((row) => row.checked).map((row) => row.id));
  }
  if (mapId === 'weather') {
    const sections = buildWeatherLegendSections([], defaultWeatherControls(), new Set());
    const flat = [
      ...sections.points,
      ...sections.stations,
      ...sections.stationTypes,
      ...sections.areas,
      ...sections.backgrounds,
    ];
    return new Set(flat.filter((row) => row.checked).map((row) => row.id));
  }
  return new Set(
    defaultCommunityMapLegendRows(communityObjects).filter((row) => row.checked).map((row) => row.id),
  );
}

export { defaultUnifiedCheckedIds, unifiedLegendValidIds } from '@/lib/maps/unified-map-legend';

/** The preset named in a `/map?preset=` link, or null. */
export function readMapPreset(params: URLSearchParams): MapPresetId | null {
  const raw = params.get(MAP_PRESET_QUERY_PARAM);
  return raw && isMapPresetId(raw) ? raw : null;
}

/** Build `/map` href for a preset (other query keys may be merged by callers). */
export function mapPresetHref(preset: MapPresetId, params?: URLSearchParams): string {
  const search = new URLSearchParams(params);
  search.set(MAP_PRESET_QUERY_PARAM, preset);
  const query = search.toString();
  return query ? `/map?${query}` : '/map';
}