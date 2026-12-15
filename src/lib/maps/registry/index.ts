import type { MapTypeId } from '@/lib/maps/map-types';
import { BACKCOUNTRY_REGISTRY_ENTRIES } from '@/lib/maps/registry/entries-backcountry';
import { COMMUNITY_REGISTRY_ENTRIES } from '@/lib/maps/registry/entries-community';
import { FISHING_REGISTRY_ENTRIES } from '@/lib/maps/registry/entries-fishing';
import { SHARED_MAP_REGISTRY_ENTRIES } from '@/lib/maps/registry/entries-shared';
import { WEATHER_REGISTRY_ENTRIES } from '@/lib/maps/registry/entries-weather';
import { MAP_LAYER_GROUPS, type MapLayerRegistryEntry } from '@/lib/maps/registry/types';

export type { MapLayerGroup, MapLayerRegistryEntry } from '@/lib/maps/registry/types';
export { MAP_LAYER_GROUPS };

const SHARED_IDS = new Set(SHARED_MAP_REGISTRY_ENTRIES.map((entry) => entry.id));

function withoutSharedIds(entries: readonly MapLayerRegistryEntry[]): MapLayerRegistryEntry[] {
  return entries.filter((entry) => !SHARED_IDS.has(entry.id));
}

export const MAP_LAYER_REGISTRY: readonly MapLayerRegistryEntry[] = [
  ...BACKCOUNTRY_REGISTRY_ENTRIES,
  ...withoutSharedIds(FISHING_REGISTRY_ENTRIES),
  ...WEATHER_REGISTRY_ENTRIES,
  ...COMMUNITY_REGISTRY_ENTRIES,
  ...SHARED_MAP_REGISTRY_ENTRIES,
];

const BY_ID = new Map(MAP_LAYER_REGISTRY.map((entry) => [entry.id, entry]));

export function mapLayerRegistryEntry(id: string): MapLayerRegistryEntry | undefined {
  return BY_ID.get(id);
}

export function mapLayerRegistryForMap(mapId: MapTypeId): MapLayerRegistryEntry[] {
  return MAP_LAYER_REGISTRY.filter((entry) => entry.maps[mapId] != null).sort(
    (a, b) => (a.maps[mapId]!.legendOrder - b.maps[mapId]!.legendOrder),
  );
}

export function mapLayerRegistryLegendRowIds(mapId: MapTypeId): string[] {
  return mapLayerRegistryForMap(mapId)
    .filter((entry) => isLegendRowForMap(entry, mapId))
    .map((entry) => entry.id);
}

/** Rows that appear in the legend UI (not fishing paint-catalog-only rows). */
export function isLegendRowForMap(entry: MapLayerRegistryEntry, mapId: MapTypeId): boolean {
  if (mapId === 'fishing') {
    return entry.fishing?.role === 'row';
  }
  if (mapId === 'community') {
    return entry.community?.template === 'row' || entry.community?.template === 'route-group' || entry.community?.template === 'pin-kind';
  }
  return entry.maps[mapId] != null && entry.maps[mapId]!.legendOrder >= 0;
}

export function mapLayerRegistryMoreIds(mapId: MapTypeId): Set<string> {
  const ids = new Set<string>();
  for (const entry of mapLayerRegistryForMap(mapId)) {
    if (entry.maps[mapId]?.more) ids.add(entry.id);
  }
  return ids;
}

export function assertMapLayerRegistryValid(): void {
  const seen = new Set<string>();
  for (const entry of MAP_LAYER_REGISTRY) {
    if (seen.has(entry.id)) {
      throw new Error(`Duplicate map layer registry id: ${entry.id}`);
    }
    seen.add(entry.id);
    if (!MAP_LAYER_GROUPS.includes(entry.group)) {
      throw new Error(`Invalid map layer group for ${entry.id}: ${entry.group}`);
    }
    for (const mapId of Object.keys(entry.maps) as MapTypeId[]) {
      if (!['backcountry', 'weather', 'fishing', 'community'].includes(mapId)) {
        throw new Error(`Invalid map id on registry entry ${entry.id}: ${mapId}`);
      }
    }
  }
}

/** Ids every map can toggle or draw through its legend (includes fishing catalog and community pin kinds). */
export function renderedLayerRegistryIdsForMap(mapId: MapTypeId): string[] {
  return mapLayerRegistryForMap(mapId).map((entry) => entry.id);
}