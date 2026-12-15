import { ACTIVITIES, isActivity, mapColorForActivity } from '@/lib/activities';
import { backcountryMapLegendSwatch } from '@/lib/maps/backcountry-map-legend';
import { buildBackcountryMapLegendRows } from '@/lib/maps/backcountry-map-legend';
import { communityMapLegendSwatch } from '@/lib/maps/community-map-legend';
import { communityPinChips } from '@/lib/maps/community-map-legend';
import { fishingMapLegendSwatch } from '@/lib/maps/fishing-map-legend';
import {
  FISHING_LEGEND_ENTRIES,
  FISHING_LEGEND_ROWS,
  fishingLegendRowEntries,
  type FishingLegendEntry,
} from '@/lib/maps/layers/fishing-meta';
import type { MapLegendRowBase } from '@/lib/maps/map-legend';
import { MAP_LAYER_GROUPS, mapLayerRegistryEntry } from '@/lib/maps/registry';
import { buildWeatherLegendSections } from '@/lib/maps/weather-map-legend';
import type { WeatherControls } from '@/lib/maps/objects/weather-controls';
import { emptyFilters, type ExploreFilters } from '@/lib/maps/map-explore';
import type { MapObject } from '@/lib/maps/objects/types';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import { communityLegendId } from '@/lib/maps/objects/legend';
import {
  routeActivityLabel,
  unifiedRouteActivityId,
} from '@/lib/maps/unified-map-legend-migrate';
import { unifiedLegendRowSelectionKind } from '@/lib/maps/unified-map-legend';

export const UNIFIED_LEGEND_TYPES = ['pin', 'line', 'overlay', 'background'] as const;
export type UnifiedLegendType = (typeof UNIFIED_LEGEND_TYPES)[number];

export const UNIFIED_LEGEND_TYPE_LABELS: Record<UnifiedLegendType, string> = {
  pin: 'Pins — points on the map',
  line: 'Lines — trails, rivers, and routes',
  overlay: 'Overlays — shaded areas',
  background: 'Background pictures — radar and imagery',
};

export type UnifiedLegendTopicSection = {
  id: string;
  label: string;
  types: Array<{ id: UnifiedLegendType; label: string; rows: MapLegendRowBase[] }>;
};

export type UnifiedLegendRow = MapLegendRowBase & {
  topic: (typeof MAP_LAYER_GROUPS)[number];
  legendType: UnifiedLegendType;
  selectionKind: 'checkbox' | 'radio';
};

function totalCount(
  totals: Readonly<Record<string, number>> | undefined,
  id: string,
): number | undefined {
  if (!totals || !(id in totals)) return undefined;
  return totals[id];
}

function fishingEntryType(entry: FishingLegendEntry): UnifiedLegendType {
  if (entry.variant === 'depth') return 'background';
  if (entry.variant === 'line') return 'line';
  if (entry.variant === 'fill') return 'overlay';
  return 'pin';
}

function registryLegendType(id: string): UnifiedLegendType {
  const entry = mapLayerRegistryEntry(id);
  if (entry?.weather?.control === 'background') return 'background';
  if (entry?.weather?.control === 'area') return 'overlay';
  if (entry?.backcountry?.variant === 'line') return 'line';
  if (entry?.backcountry?.variant === 'fill') return 'overlay';
  if (entry?.weather) return 'pin';
  if (entry?.backcountry?.variant === 'dot') return 'pin';
  return 'pin';
}

function sortRows(rows: UnifiedLegendRow[]): UnifiedLegendRow[] {
  const typeOrder = (t: UnifiedLegendType) => UNIFIED_LEGEND_TYPES.indexOf(t);
  return rows.slice().sort((a, b) => {
    const ta = MAP_LAYER_GROUPS.indexOf(a.topic);
    const tb = MAP_LAYER_GROUPS.indexOf(b.topic);
    if (ta !== tb) return ta - tb;
    const la = typeOrder(a.legendType);
    const lb = typeOrder(b.legendType);
    if (la !== lb) return la - lb;
    return a.label.localeCompare(b.label);
  });
}

function topicSections(rows: UnifiedLegendRow[]): UnifiedLegendTopicSection[] {
  const topics: UnifiedLegendTopicSection[] = [];
  for (const group of MAP_LAYER_GROUPS) {
    const inTopic = rows.filter((row) => row.topic === group);
    if (inTopic.length === 0) continue;
    const types: UnifiedLegendTopicSection['types'] = [];
    for (const type of UNIFIED_LEGEND_TYPES) {
      const typeRows = inTopic.filter((row) => row.legendType === type);
      if (typeRows.length === 0) continue;
      types.push({ id: type, label: UNIFIED_LEGEND_TYPE_LABELS[type], rows: typeRows });
    }
    topics.push({ id: group, label: group, types });
  }
  return topics;
}

export function buildUnifiedMapLegendLayout(input: {
  checked: ReadonlySet<string>;
  backcountryCounts: Readonly<Record<string, number>>;
  backcountryEnabled: ReadonlySet<MapLegendGroupId>;
  fishingCounts: Readonly<Record<string, number>>;
  weatherObjects: MapObject[];
  weatherControls: WeatherControls;
  weatherLoading: ReadonlySet<string>;
  communityObjects: MapObject[];
  communityFilters: ExploreFilters;
  weatherTotalCounts?: Readonly<Record<string, number>>;
  communityTotalCounts?: Readonly<Record<string, number>>;
}): { rows: UnifiedLegendRow[]; topics: UnifiedLegendTopicSection[] } {
  const rows: UnifiedLegendRow[] = [];

  for (const row of buildBackcountryMapLegendRows(input.backcountryCounts, input.backcountryEnabled)) {
    const topic = (mapLayerRegistryEntry(row.id)?.group ?? 'Backcountry') as UnifiedLegendRow['topic'];
    rows.push({
      ...row,
      checked: input.checked.has(row.id),
      more: false,
      topic,
      legendType: registryLegendType(row.id),
      selectionKind: unifiedLegendRowSelectionKind(row.id),
      count: totalCount(input.backcountryCounts, row.id) ?? row.count,
    });
  }

  for (const entry of FISHING_LEGEND_ENTRIES) {
    const topic = 'Fish' as const;
    rows.push({
      id: entry.id,
      label: entry.label,
      swatch: fishingMapLegendSwatch(entry),
      count: totalCount(input.fishingCounts, entry.id) ?? 0,
      checked: input.checked.has(entry.id),
      more: false,
      topic,
      legendType: fishingEntryType(entry),
      selectionKind: unifiedLegendRowSelectionKind(entry.id),
    });
  }

  const weatherSections = buildWeatherLegendSections(
    input.weatherObjects,
    input.weatherControls,
    input.weatherLoading,
  );
  const weatherFlat = [
    ...weatherSections.points,
    ...weatherSections.stations,
    ...weatherSections.stationTypes,
    ...weatherSections.areas,
    ...weatherSections.backgrounds,
  ];
  for (const row of weatherFlat) {
    const topic = (mapLayerRegistryEntry(row.id)?.group ?? 'Weather') as UnifiedLegendRow['topic'];
    const weatherCount = totalCount(input.weatherTotalCounts, row.id);
    rows.push({
      ...row,
      count: weatherCount ?? row.count,
      checked: input.checked.has(row.id),
      more: false,
      topic,
      legendType: registryLegendType(row.id),
      selectionKind: unifiedLegendRowSelectionKind(row.id),
    });
  }

  const photos =
    totalCount(input.communityTotalCounts, 'photos')
    ?? input.communityObjects.filter((o) => communityLegendId(o) === 'photos').length;
  if (photos > 0) {
    rows.push({
      id: 'photos',
      label: 'Photos',
      swatch: communityMapLegendSwatch('photos'),
      count: photos,
      checked: input.checked.has('photos'),
      more: false,
      topic: 'Community',
      legendType: 'pin',
      selectionKind: unifiedLegendRowSelectionKind('photos'),
    });
  }
  for (const activity of ACTIVITIES) {
    const id = unifiedRouteActivityId(activity);
    const count = totalCount(input.communityTotalCounts, id) ?? 0;
    if (count === 0) continue;
    rows.push({
      id,
      label: routeActivityLabel(activity),
      swatch: {
        kind: 'line',
        color: mapColorForActivity(activity),
        dashed: activity === 'walk' || activity === 'hike' || activity === 'run' || activity === 'trail_run',
      },
      count,
      checked: input.checked.has(id),
      more: false,
      topic: 'Community',
      legendType: 'line',
      selectionKind: unifiedLegendRowSelectionKind(id),
    });
  }
  for (const chip of communityPinChips(input.communityObjects, emptyFilters)) {
    rows.push({
      id: chip.id,
      label: chip.label,
      swatch: communityMapLegendSwatch(chip.id as MapLegendGroupId),
      count: totalCount(input.communityTotalCounts, chip.id) ?? chip.count,
      checked: input.checked.has(chip.id),
      more: false,
      topic: 'Community',
      legendType: 'pin',
      selectionKind: unifiedLegendRowSelectionKind(chip.id),
    });
  }

  const sorted = sortRows(rows);
  return { rows: sorted, topics: topicSections(sorted) };
}

export function defaultUnifiedFishingCatalogChecked(): Set<string> {
  const on = new Set<string>();
  for (const row of FISHING_LEGEND_ROWS) {
    if (!row.defaultOn) continue;
    for (const entry of fishingLegendRowEntries(row.id)) on.add(entry.id);
  }
  return on;
}