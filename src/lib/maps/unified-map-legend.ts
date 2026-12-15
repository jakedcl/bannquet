import { backcountryMapLegendSwatch } from '@/lib/maps/backcountry-map-legend';
import { buildBackcountryMapLegendRows } from '@/lib/maps/backcountry-map-legend';
import { buildCommunityMapLegendRows } from '@/lib/maps/community-map-legend';
import { buildFishingMapLegendRows } from '@/lib/maps/fishing-map-legend';
import { BACKCOUNTRY_LEGEND_ENTRIES } from '@/lib/maps/layers/backcountry-meta';
import { defaultFishingMapLegendRows } from '@/lib/maps/fishing-map-legend';
import { FISHING_LEGEND_ROWS } from '@/lib/maps/layers/fishing-meta';
import type { MapLegendRowBase, MapLegendGroupSpec } from '@/lib/maps/map-legend';
import { MAP_LAYER_GROUPS } from '@/lib/maps/registry';
import { mapLayerRegistryEntry } from '@/lib/maps/registry';
import { buildWeatherLegendSections } from '@/lib/maps/weather-map-legend';
import type { WeatherControls } from '@/lib/maps/objects/weather-controls';
import {
  toggleWeatherPoint,
  toggleWeatherStationType,
  setWeatherArea,
  setWeatherBackground,
  weatherCheckedIdsFromControls,
  type WeatherAreaId,
  type WeatherBackgroundId,
  type WeatherPointId,
  type WeatherStationTypeId,
} from '@/lib/maps/objects/weather-controls';
import type { ExploreFilters } from '@/lib/maps/map-explore';
import type { MapObject } from '@/lib/maps/objects/types';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import { backcountryLegendEnabledFromCheckedRowIds } from '@/lib/maps/backcountry-map-legend';
import { fishingLegendEnabledFromCheckedRowIds } from '@/lib/maps/fishing-map-legend';
import { communityExploreFiltersFromCheckedIds } from '@/lib/maps/community-map-legend';
import { weatherControlsFromSavedIds } from '@/lib/maps/objects/weather-controls';
import { defaultBackcountryLegendEnabled } from '@/lib/maps/layers/backcountry-legend-controls';
import { defaultFishingLegendEnabled } from '@/lib/maps/layers/fishing-legend-controls';

export const UNIFIED_MAP_LEGEND_ID = 'map';

export const UNIFIED_MAP_LEGEND_GROUP_SPECS: MapLegendGroupSpec[] = MAP_LAYER_GROUPS.map((group) => ({
  id: group,
  label: group,
}));

type UnifiedRowSource = {
  rows: MapLegendRowBase[];
  orderKey: (id: string) => number;
};

function registryGroup(id: string, fallback?: string): string | undefined {
  return mapLayerRegistryEntry(id)?.group ?? fallback;
}

function fishingLegendRowGroup(rowId: string): string {
  const row = FISHING_LEGEND_ROWS.find((candidate) => candidate.id === rowId);
  const registryId = row?.swatchEntryId ?? rowId;
  return registryGroup(registryId, registryGroup(rowId, 'Fish')) ?? 'Fish';
}

function weatherFlatRows(
  objects: MapObject[],
  controls: WeatherControls,
  loading: ReadonlySet<string>,
): MapLegendRowBase[] {
  const sections = buildWeatherLegendSections(objects, controls, loading);
  return [
    ...sections.points,
    ...sections.stations,
    ...sections.stationTypes,
    ...sections.areas,
    ...sections.backgrounds,
  ].map((row) => ({
    ...row,
    swatch: row.swatch,
    group: registryGroup(row.id, 'Weather'),
  }));
}

function backcountryOrder(id: string): number {
  return mapLayerRegistryEntry(id)?.maps.backcountry?.legendOrder ?? 999;
}

function fishingOrder(id: string): number {
  return mapLayerRegistryEntry(id)?.maps.fishing?.legendOrder ?? 999;
}

function weatherOrder(id: string): number {
  return mapLayerRegistryEntry(id)?.maps.weather?.legendOrder ?? 999;
}

function communityOrder(id: string): number {
  return mapLayerRegistryEntry(id)?.maps.community?.legendOrder ?? 999;
}

function groupSortIndex(group?: string): number {
  if (!group) return MAP_LAYER_GROUPS.length;
  const idx = MAP_LAYER_GROUPS.indexOf(group as (typeof MAP_LAYER_GROUPS)[number]);
  return idx === -1 ? MAP_LAYER_GROUPS.length : idx;
}

function applyChecked(rows: MapLegendRowBase[], checked: ReadonlySet<string>): MapLegendRowBase[] {
  return rows.map((row) => ({ ...row, checked: checked.has(row.id) }));
}

function mergeUnifiedRows(sources: UnifiedRowSource[], checked: ReadonlySet<string>): MapLegendRowBase[] {
  const byId = new Map<string, MapLegendRowBase>();
  for (const source of sources) {
    for (const row of source.rows) {
      if (!byId.has(row.id)) byId.set(row.id, { ...row });
    }
  }
  const merged = [...byId.values()].map((row) => ({
    ...row,
    // Keep groups assigned by source builders (e.g. fishing rows use swatchEntryId → Water).
    group: row.group ?? registryGroup(row.id),
    checked: checked.has(row.id),
  }));
  merged.sort((a, b) => {
    const ga = groupSortIndex(a.group);
    const gb = groupSortIndex(b.group);
    if (ga !== gb) return ga - gb;
    const oa = Math.min(
      backcountryOrder(a.id),
      fishingOrder(a.id),
      weatherOrder(a.id),
      communityOrder(a.id),
    );
    const ob = Math.min(
      backcountryOrder(b.id),
      fishingOrder(b.id),
      weatherOrder(b.id),
      communityOrder(b.id),
    );
    if (oa !== ob) return oa - ob;
    return a.label.localeCompare(b.label);
  });
  return merged;
}

export function buildUnifiedMapLegendRows(input: {
  checked: ReadonlySet<string>;
  backcountryCounts: Readonly<Record<string, number>>;
  backcountryEnabled: ReadonlySet<MapLegendGroupId>;
  fishingCounts: Readonly<Record<string, number>>;
  fishingEnabled: ReadonlySet<MapLegendGroupId>;
  weatherObjects: MapObject[];
  weatherControls: WeatherControls;
  weatherLoading: ReadonlySet<string>;
  communityObjects: MapObject[];
  communityFilters: ExploreFilters;
}): MapLegendRowBase[] {
  const backcountryRows = buildBackcountryMapLegendRows(input.backcountryCounts, input.backcountryEnabled).map(
    (row) => ({
      ...row,
      group: registryGroup(row.id, 'Land'),
    }),
  );
  const fishingRows = buildFishingMapLegendRows(input.fishingCounts, input.fishingEnabled).map((row) => ({
    ...row,
    group: fishingLegendRowGroup(row.id),
  }));
  const weatherRows = weatherFlatRows(input.weatherObjects, input.weatherControls, input.weatherLoading);
  const communityRows = buildCommunityMapLegendRows(input.communityObjects, input.communityFilters).map((row) => ({
    ...row,
    group: registryGroup(row.id, 'Community'),
  }));

  return mergeUnifiedRows(
    [
      { rows: backcountryRows, orderKey: backcountryOrder },
      { rows: fishingRows, orderKey: fishingOrder },
      { rows: weatherRows, orderKey: weatherOrder },
      { rows: communityRows, orderKey: communityOrder },
    ],
    input.checked,
  );
}

export function deriveMapStatesFromUnifiedChecked(
  checked: ReadonlySet<string>,
  communityObjects: MapObject[],
): {
  backcountryEnabled: Set<MapLegendGroupId>;
  fishingEnabled: Set<MapLegendGroupId>;
  weatherControls: ReturnType<typeof weatherControlsFromSavedIds>;
  communityFilters: ExploreFilters;
} {
  const bcRows = BACKCOUNTRY_LEGEND_ENTRIES.map((entry) => ({
    id: entry.id,
    label: entry.label,
    swatch: backcountryMapLegendSwatch(entry),
    checked: false,
  }));
  const bcChecked = new Set([...checked].filter((id) => bcRows.some((r) => r.id === id)));
  const backcountryEnabled =
    bcChecked.size > 0
      ? backcountryLegendEnabledFromCheckedRowIds(
          applyChecked(bcRows, bcChecked),
          bcChecked,
        )
      : defaultBackcountryLegendEnabled();

  const fishRows = defaultFishingMapLegendRows();
  const fishChecked = new Set([...checked].filter((id) => fishRows.some((r) => r.id === id)));
  const fishingEnabled =
    fishChecked.size > 0
      ? fishingLegendEnabledFromCheckedRowIds(applyChecked(fishRows, fishChecked), fishChecked)
      : defaultFishingLegendEnabled();

  const weatherIds = [...checked].filter((id) => mapLayerRegistryEntry(id)?.maps.weather);
  const weatherControls = weatherControlsFromSavedIds(weatherIds);

  const communityFilters = communityExploreFiltersFromCheckedIds(communityObjects, checked);

  return { backcountryEnabled, fishingEnabled, weatherControls, communityFilters };
}

function withoutRegistryMapIds(checked: ReadonlySet<string>, mapId: 'backcountry' | 'fishing' | 'weather' | 'community') {
  return [...checked].filter((rowId) => !mapLayerRegistryEntry(rowId)?.maps[mapId]);
}

export function toggleUnifiedLegendRow(checked: ReadonlySet<string>, id: string): Set<string> {
  const entry = mapLayerRegistryEntry(id);
  if (entry?.weather) {
    let controls = weatherControlsFromSavedIds(checked);
    const control = entry.weather.control;
    if (control === 'point') {
      controls = toggleWeatherPoint(controls, id as WeatherPointId);
    } else if (control === 'stationType') {
      controls = toggleWeatherStationType(controls, id as WeatherStationTypeId);
    } else if (control === 'area') {
      controls = setWeatherArea(controls, checked.has(id) ? null : (id as WeatherAreaId));
    } else if (control === 'background') {
      controls = setWeatherBackground(controls, checked.has(id) ? null : (id as WeatherBackgroundId));
    }
    return new Set([...withoutRegistryMapIds(checked, 'weather'), ...weatherCheckedIdsFromControls(controls)]);
  }
  const next = new Set(checked);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

/** When picking area/background from weather-specific handlers in unified UI. */
export function setUnifiedWeatherArea(checked: ReadonlySet<string>, area: WeatherAreaId | null): Set<string> {
  const nextControls = setWeatherArea(weatherControlsFromSavedIds(checked), area);
  return new Set([...withoutRegistryMapIds(checked, 'weather'), ...weatherCheckedIdsFromControls(nextControls)]);
}

export function setUnifiedWeatherBackground(
  checked: ReadonlySet<string>,
  background: WeatherBackgroundId | null,
): Set<string> {
  const nextControls = setWeatherBackground(weatherControlsFromSavedIds(checked), background);
  return new Set([...withoutRegistryMapIds(checked, 'weather'), ...weatherCheckedIdsFromControls(nextControls)]);
}