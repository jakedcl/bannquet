import type { MapTypeId } from '@/lib/maps/map-types';
import {
  isLegendRowForMap,
  mapLayerRegistryForMap,
  mapLayerRegistryLegendRowIds,
} from '@/lib/maps/registry';
import { defaultBackcountryMapLegendRows } from '@/lib/maps/backcountry-map-legend';
import { defaultFishingMapLegendRows } from '@/lib/maps/fishing-map-legend';
import { defaultCommunityMapLegendRows } from '@/lib/maps/community-map-legend';
import { buildWeatherLegendSections } from '@/lib/maps/weather-map-legend';
import { defaultWeatherControls } from '@/lib/maps/objects/weather-controls';
import { weatherMapObjectsFromConfig } from '@/lib/maps/objects/weather';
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
    const objects = weatherMapObjectsFromConfig();
    const sections = buildWeatherLegendSections(objects, defaultWeatherControls(), new Set());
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

/** Default checked rows when nothing is saved and no URL override: every registry row defaultOn on any map. */
export function defaultUnifiedCheckedIds(dynamicCommunityIds: Iterable<string> = []): Set<string> {
  const ids = new Set<string>();
  for (const mapId of ['backcountry', 'fishing', 'weather', 'community'] as const) {
    for (const entry of mapLayerRegistryForMap(mapId)) {
      if (!isLegendRowForMap(entry, mapId)) continue;
      if (entry.maps[mapId]?.defaultOn) ids.add(entry.id);
    }
  }
  for (const id of dynamicCommunityIds) ids.add(id);
  return ids;
}

/** Every id the unified legend may expose (registry rows plus dynamic community rows). */
export function unifiedLegendValidIds(dynamicCommunityIds: Iterable<string> = []): Set<string> {
  const valid = new Set<string>();
  for (const mapId of ['backcountry', 'fishing', 'weather', 'community'] as const) {
    for (const id of mapLayerRegistryLegendRowIds(mapId)) valid.add(id);
  }
  for (const id of dynamicCommunityIds) valid.add(id);
  return valid;
}

/** Build `/map` href for a preset (other query keys may be merged by callers). */
export function mapPresetHref(preset: MapPresetId, params?: URLSearchParams): string {
  const search = new URLSearchParams(params);
  search.set(MAP_PRESET_QUERY_PARAM, preset);
  const query = search.toString();
  return query ? `/map?${query}` : '/map';
}