import { ACTIVITIES } from '@/lib/activities';
import { backcountryMapLegendSwatch } from '@/lib/maps/backcountry-map-legend';
import { backcountryLegendEnabledFromCheckedRowIds } from '@/lib/maps/backcountry-map-legend';
import { defaultBackcountryLegendEnabled } from '@/lib/maps/layers/backcountry-legend-controls';
import {
  isFishingCatalogEntryId,
  isFishingLegendRowId,
} from '@/lib/maps/layers/fishing-legend-controls';
import { BACKCOUNTRY_LEGEND_ENTRIES } from '@/lib/maps/layers/backcountry-meta';
import { emptyFilters, type ExploreFilters } from '@/lib/maps/map-explore';
import type { MapLegendGroupSpec, MapLegendRowBase } from '@/lib/maps/map-legend';
import {
  isLegendRowForMap,
  mapLayerRegistryEntry,
  mapLayerRegistryForMap,
  mapLayerRegistryLegendRowIds,
  MAP_LAYER_GROUPS,
} from '@/lib/maps/registry';
import type { WeatherControls } from '@/lib/maps/objects/weather-controls';
import {
  setWeatherArea,
  setWeatherBackground,
  toggleWeatherPoint,
  toggleWeatherStationType,
  weatherCheckedIdsFromControls,
  weatherControlForLayerId,
  weatherControlsFromSavedIds,
  type WeatherAreaId,
  type WeatherBackgroundId,
  type WeatherPointId,
  type WeatherStationTypeId,
} from '@/lib/maps/objects/weather-controls';
import type { MapObject } from '@/lib/maps/objects/types';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import { communityPinChips } from '@/lib/maps/community-map-legend';
import {
  buildUnifiedMapLegendLayout,
  defaultUnifiedFishingCatalogChecked,
  type UnifiedLegendTopicSection,
} from '@/lib/maps/unified-map-legend-layout';
import {
  migrateUnifiedLegendCheckedIds,
  unifiedRouteActivityId,
} from '@/lib/maps/unified-map-legend-migrate';

export const UNIFIED_MAP_LEGEND_ID = 'map';

/** Choose-one weather groups use a round radio; everything else is a checkbox. */
export function unifiedLegendRowSelectionKind(rowId: string): 'checkbox' | 'radio' {
  const weatherControl = weatherControlForLayerId(rowId);
  if (weatherControl === 'area' || weatherControl === 'background') return 'radio';
  return 'checkbox';
}

export const UNIFIED_MAP_LEGEND_GROUP_SPECS: MapLegendGroupSpec[] = MAP_LAYER_GROUPS.map((group) => ({
  id: group,
  label: group,
}));

export { migrateUnifiedLegendCheckedIds };

export function buildUnifiedMapLegendRows(input: {
  checked: ReadonlySet<string>;
  backcountryCounts: Readonly<Record<string, number>>;
  backcountryEnabled: ReadonlySet<MapLegendGroupId>;
  fishingCounts: Readonly<Record<string, number>>;
  weatherObjects: MapObject[];
  weatherControls: WeatherControls;
  weatherLoading: ReadonlySet<string>;
  communityObjects: MapObject[];
  communityFilters: ExploreFilters;
}): MapLegendRowBase[] {
  return buildUnifiedMapLegendLayout(input).rows;
}

export function buildUnifiedMapLegendTopics(
  input: Parameters<typeof buildUnifiedMapLegendLayout>[0],
): UnifiedLegendTopicSection[] {
  return buildUnifiedMapLegendLayout(input).topics;
}

function unifiedCommunityExploreFilters(
  checked: ReadonlySet<string>,
  communityObjects: MapObject[],
): ExploreFilters {
  const chips = communityPinChips(communityObjects, emptyFilters);
  const kinds: ExploreFilters['kinds'] = [];
  if (checked.has('photos')) kinds.push('photo');

  const activities = ACTIVITIES.filter((activity) => checked.has(unifiedRouteActivityId(activity)));
  if (activities.length > 0) kinds.push('route');

  let pinKinds: string[] = [];
  if (checked.has('pins')) {
    if (chips.length > 0) kinds.push('pin');
  } else {
    pinKinds = chips.filter((chip) => checked.has(chip.id)).map((chip) => chip.id.slice('pin:'.length));
    if (pinKinds.length > 0) kinds.push('pin');
  }

  return {
    kinds,
    groups: [],
    activities,
    pinKinds,
    query: '',
  };
}

/** Legend row ids that depend on what is on the map (routes, pins, photos). */
export function unifiedDynamicCommunityLegendIds(objects: MapObject[]): string[] {
  const ids = ['photos'];
  for (const activity of ACTIVITIES) ids.push(unifiedRouteActivityId(activity));
  for (const chip of communityPinChips(objects, emptyFilters)) ids.push(chip.id);
  return ids;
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
          bcRows.map((row) => ({ ...row, checked: bcChecked.has(row.id) })),
          bcChecked,
        )
      : defaultBackcountryLegendEnabled();

  const fishingEnabled = new Set<MapLegendGroupId>();
  for (const id of checked) {
    if (isFishingCatalogEntryId(id) || isFishingLegendRowId(id)) fishingEnabled.add(id as MapLegendGroupId);
  }
  const fishing =
    fishingEnabled.size > 0
      ? fishingEnabled
      : (defaultUnifiedFishingCatalogChecked() as Set<MapLegendGroupId>);

  const weatherIds = [...checked].filter((id) => mapLayerRegistryEntry(id)?.maps.weather);
  const weatherControls = weatherControlsFromSavedIds(weatherIds);

  const communityFilters = unifiedCommunityExploreFilters(checked, communityObjects);

  return { backcountryEnabled, fishingEnabled: fishing, weatherControls, communityFilters };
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

export function unifiedLegendValidIds(dynamicCommunityIds: Iterable<string> = []): Set<string> {
  const valid = new Set<string>();
  for (const mapId of ['backcountry', 'fishing', 'weather', 'community'] as const) {
    for (const id of mapLayerRegistryLegendRowIds(mapId)) valid.add(id);
  }
  for (const id of defaultUnifiedFishingCatalogChecked()) valid.add(id);
  for (const id of dynamicCommunityIds) valid.add(id);
  for (const activity of ACTIVITIES) valid.add(unifiedRouteActivityId(activity));
  valid.add('photos');
  return valid;
}

export function defaultUnifiedCheckedIds(dynamicCommunityIds: Iterable<string> = []): Set<string> {
  const ids = new Set<string>();
  for (const mapId of ['backcountry', 'weather'] as const) {
    for (const entry of mapLayerRegistryForMap(mapId)) {
      if (!isLegendRowForMap(entry, mapId)) continue;
      if (entry.maps[mapId]?.defaultOn) ids.add(entry.id);
    }
  }
  for (const id of defaultUnifiedFishingCatalogChecked()) ids.add(id);
  for (const id of dynamicCommunityIds) ids.add(id);
  return ids;
}

export function loadUnifiedLegendCheckedIds(
  saved: readonly string[] | null,
  dynamicCommunityIds: Iterable<string>,
  communityObjects: MapObject[] = [],
): Set<string> {
  const defaults = defaultUnifiedCheckedIds(dynamicCommunityIds);
  if (!saved || saved.length === 0) return defaults;
  const migrated = migrateUnifiedLegendCheckedIds(saved, communityObjects);
  const valid = unifiedLegendValidIds(dynamicCommunityIds);
  const filtered = [...migrated].filter((id) => valid.has(id));
  return filtered.length > 0 ? new Set(filtered) : defaults;
}