import {
  defaultFishingLegendEnabled,
  FISHING_LEGEND_UI_ENTRIES,
} from '@/lib/maps/layers/fishing-legend-controls';
import {
  FISHING_LEGEND_GROUPS,
  type FishingLegendEntry,
} from '@/lib/maps/layers/fishing-meta';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import type { MapHubSearchGroup } from '@/lib/maps/map-hub-search';
import type { MapLegendGroupSpec, MapLegendRowBase, MapLegendSwatch } from '@/lib/maps/map-legend';

export const FISHING_MAP_LEGEND_ID = 'fishing';

const DEPTH_GRADIENT_STOPS = ['#0a3d5c', '#1a6b8a', '#4a9ab8'] as const;

const FRESHWATER_LEGEND_GROUPS = FISHING_LEGEND_GROUPS.filter((g) => g.id !== 'saltwater').map((g) => g.id);

export const FISHING_MAP_LEGEND_GROUP_SPECS: MapLegendGroupSpec[] = FISHING_LEGEND_GROUPS.map((group) => ({
  id: group.id,
  label: group.label,
}));

export function fishingMapLegendSwatch(entry: FishingLegendEntry): MapLegendSwatch {
  if (entry.variant === 'depth') {
    return { kind: 'gradient', stops: DEPTH_GRADIENT_STOPS };
  }
  if (entry.variant === 'line') {
    const dashed =
      entry.id.includes('stream') ||
      entry.id === 'special_regulation' ||
      entry.id === 'restricted_stream' ||
      entry.id === 'usgs_flow';
    return { kind: 'line', color: entry.color, dashed };
  }
  if (entry.variant === 'fill') {
    return { kind: 'fill', color: entry.color };
  }
  if (entry.variant === 'ring') {
    return { kind: 'dot', color: entry.color, ring: true };
  }
  return { kind: 'dot', color: entry.color };
}

export function fishingMapLegendRowChecked(
  entryId: string,
  group: string,
  enabled: ReadonlySet<MapLegendGroupId>,
): boolean {
  return enabled.has(entryId) && enabled.has(`group:${group}`);
}

export function buildFishingMapLegendRows(
  counts: Readonly<Record<string, number>>,
  enabled: ReadonlySet<MapLegendGroupId>,
): MapLegendRowBase[] {
  return FISHING_LEGEND_UI_ENTRIES.map((entry) => ({
    id: entry.id,
    label: entry.label,
    swatch: fishingMapLegendSwatch(entry),
    count: counts[entry.id] ?? 0,
    checked: fishingMapLegendRowChecked(entry.id, entry.group, enabled),
    group: entry.group,
  }));
}

export function defaultFishingMapLegendRows(counts: Readonly<Record<string, number>> = {}): MapLegendRowBase[] {
  return buildFishingMapLegendRows(counts, defaultFishingLegendEnabled());
}

/** Hub search group is shown only when its matching legend section is enabled. */
export function fishingHubSearchGroupAllowed(
  enabled: ReadonlySet<MapLegendGroupId>,
  hubGroup: Extract<MapHubSearchGroup, 'freshwater' | 'saltwater'>,
): boolean {
  if (hubGroup === 'saltwater') return enabled.has('group:saltwater');
  return FRESHWATER_LEGEND_GROUPS.some((group) => enabled.has(`group:${group}` as MapLegendGroupId));
}

export function fishingLegendEnabledFromCheckedRowIds(
  rows: readonly MapLegendRowBase[],
  checked: ReadonlySet<string>,
): Set<MapLegendGroupId> {
  const enabled = new Set<MapLegendGroupId>();
  for (const row of rows) {
    if (!checked.has(row.id)) continue;
    enabled.add(row.id as MapLegendGroupId);
    if (row.group) enabled.add(`group:${row.group}` as MapLegendGroupId);
  }
  return enabled;
}
