import { ACTIVITIES } from '@/lib/activities';
import {
  backcountryLegendEnabledFromCheckedRowIds,
  buildBackcountryMapLegendRows,
} from '@/lib/maps/backcountry-map-legend';
import { defaultBackcountryLegendEnabled } from '@/lib/maps/layers/backcountry-legend-controls';
import {
  isFishingCatalogEntryId,
  isFishingLegendRowId,
} from '@/lib/maps/layers/fishing-legend-controls';
import { BACKCOUNTRY_LEGEND_ENTRIES } from '@/lib/maps/layers/backcountry-meta';
import { FISHING_LEGEND_ENTRIES } from '@/lib/maps/layers/fishing-meta';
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
import {
  UNIFIED_COLLAPSED_ROW_SPECS,
  UNIFIED_SATELLITE_BG_ID,
  unifiedCollapsedRowChecked,
  unifiedCollapsedRowSpec,
} from '@/lib/maps/unified-map-legend-rows';
import { WEATHER_STATION_TYPE_IDS } from '@/lib/maps/registry/derive-weather';

export const UNIFIED_MAP_LEGEND_ID = 'map';

/** Choose-one weather groups use a round radio; everything else is a checkbox. */
export function unifiedLegendRowSelectionKind(rowId: string): 'checkbox' | 'radio' {
  const collapsed = unifiedCollapsedRowSpec(rowId);
  if (collapsed) return collapsed.selectionKind;
  const weatherControl = weatherControlForLayerId(rowId);
  if (weatherControl === 'area' || weatherControl === 'background') return 'radio';
  return 'checkbox';
}

export const UNIFIED_MAP_LEGEND_GROUP_SPECS: MapLegendGroupSpec[] = MAP_LAYER_GROUPS.map((group) => ({
  id: group,
  label: group === 'Backcountry' ? 'Hike' : group,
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

/** @deprecated More drawer removed; always empty. */
export function buildUnifiedMapLegendMoreRows(_input: Parameters<typeof buildUnifiedMapLegendLayout>[0]) {
  return [] as const;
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
    kinds.push('pin');
  } else {
    pinKinds = chips.filter((chip) => checked.has(chip.id)).map((chip) => chip.id.slice('pin:'.length));
    if (pinKinds.length > 0) kinds.push('pin');
  }

  const anyCommunity =
    checked.has('photos')
    || activities.length > 0
    || checked.has('pins')
    || pinKinds.length > 0;
  if (!anyCommunity) {
    return { ...emptyFilters, excludeAll: true };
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
  const ids = ['photos', 'pins'];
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
  const bcChecked = new Set([...checked].filter((id) => BACKCOUNTRY_LEGEND_ENTRIES.some((entry) => entry.id === id)));
  const backcountryRowTemplate = buildBackcountryMapLegendRows({}, defaultBackcountryLegendEnabled());
  const backcountryEnabled =
    bcChecked.size > 0
      ? backcountryLegendEnabledFromCheckedRowIds(
          backcountryRowTemplate.map((row) => ({ ...row, checked: bcChecked.has(row.id) })),
          bcChecked,
        )
      : new Set<MapLegendGroupId>();

  const fishingEnabled = new Set<MapLegendGroupId>();
  for (const id of checked) {
    if (isFishingCatalogEntryId(id) || isFishingLegendRowId(id)) fishingEnabled.add(id as MapLegendGroupId);
  }
  const fishing = fishingEnabled;

  const weatherIds = [...checked].filter((id) => mapLayerRegistryEntry(id)?.maps.weather);
  const weatherControls = weatherControlsFromSavedIds(weatherIds);

  const communityFilters = unifiedCommunityExploreFilters(checked, communityObjects);

  return { backcountryEnabled, fishingEnabled: fishing, weatherControls, communityFilters };
}

function withoutRegistryMapIds(checked: ReadonlySet<string>, mapId: 'backcountry' | 'fishing' | 'weather' | 'community') {
  return [...checked].filter((rowId) => !mapLayerRegistryEntry(rowId)?.maps[mapId]);
}

function replaceWeatherChecked(checked: ReadonlySet<string>, controls: WeatherControls): Set<string> {
  return new Set([...withoutRegistryMapIds(checked, 'weather'), ...weatherCheckedIdsFromControls(controls)]);
}

function toggleCollapsedWeatherRow(checked: ReadonlySet<string>, spec: NonNullable<ReturnType<typeof unifiedCollapsedRowSpec>>): Set<string> {
  let controls = weatherControlsFromSavedIds(checked);

  if (spec.id === UNIFIED_SATELLITE_BG_ID) {
    const active = controls.background === 'imagery:goes-color' || controls.background === 'imagery:goes-ir';
    controls = setWeatherBackground(controls, active ? null : 'imagery:goes-color');
    return replaceWeatherChecked(checked, controls);
  }
  if (spec.id === 'places') {
    const on = controls.points.has('places');
    const points = new Set(controls.points);
    if (on) {
      points.delete('places');
      points.delete('forecast');
    } else {
      points.add('places');
      points.add('forecast');
    }
    return replaceWeatherChecked(checked, { ...controls, points });
  }

  if (spec.id === 'stations') {
    const points = new Set(controls.points);
    if (points.has('stations')) {
      points.delete('stations');
    } else {
      points.add('stations');
    }
    return replaceWeatherChecked(checked, {
      ...controls,
      points,
      stationTypes: new Set(WEATHER_STATION_TYPE_IDS),
    });
  }

  if (spec.id === 'snow') {
    const on = unifiedCollapsedRowChecked(spec, checked, controls);
    const points = new Set(controls.points);
    if (on) {
      points.delete('snow');
      points.delete('lsr-snow');
      points.delete('avg-guidance');
      controls = { ...controls, points, area: null };
    } else {
      points.add('snow');
      points.add('lsr-snow');
      points.add('avg-guidance');
      controls = { ...controls, points, area: 'avalanche' };
    }
    return replaceWeatherChecked(checked, controls);
  }

  if (spec.selectionKind === 'radio') {
    const layerId = spec.memberIds[0];
    const entry = mapLayerRegistryEntry(layerId);
    if (entry?.weather?.control === 'area') {
      const on = controls.area === layerId;
      controls = setWeatherArea(controls, on ? null : (layerId as WeatherAreaId));
      return replaceWeatherChecked(checked, controls);
    }
    if (entry?.weather?.control === 'background') {
      const on = controls.background === layerId;
      controls = setWeatherBackground(controls, on ? null : (layerId as WeatherBackgroundId));
      return replaceWeatherChecked(checked, controls);
    }
  }

  const pointId = spec.memberIds[0];
  if (mapLayerRegistryEntry(pointId)?.weather?.control === 'point') {
    controls = toggleWeatherPoint(controls, pointId as WeatherPointId);
    return replaceWeatherChecked(checked, controls);
  }

  return new Set(checked);
}

export function toggleUnifiedLegendRow(checked: ReadonlySet<string>, id: string): Set<string> {
  const spec = unifiedCollapsedRowSpec(id);
  if (spec?.topic === 'Weather') {
    return toggleCollapsedWeatherRow(checked, spec);
  }
  if (spec) {
    const next = new Set(checked);
    const on = unifiedCollapsedRowChecked(spec, checked, weatherControlsFromSavedIds(checked));
    for (const member of spec.memberIds) {
      if (on) next.delete(member);
      else next.add(member);
    }
    return next;
  }

  const entry = mapLayerRegistryEntry(id);
  if (entry?.weather) {
    return toggleCollapsedWeatherRow(checked, {
      id,
      topic: 'Weather',
      label: entry.label,
      memberIds: [id],
      selectionKind: unifiedLegendRowSelectionKind(id),
      iconRowId: id,
    });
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
  for (const entry of BACKCOUNTRY_LEGEND_ENTRIES) valid.add(entry.id);
  for (const entry of FISHING_LEGEND_ENTRIES) valid.add(entry.id);
  for (const id of dynamicCommunityIds) valid.add(id);
  for (const activity of ACTIVITIES) valid.add(unifiedRouteActivityId(activity));
  valid.add('photos');
  for (const spec of UNIFIED_COLLAPSED_ROW_SPECS) {
    valid.add(spec.id);
    for (const member of spec.memberIds) valid.add(member);
  }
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
  if (ids.has('places')) ids.add('forecast');
  const snowRow = unifiedCollapsedRowSpec('snow');
  if (snowRow) {
    for (const id of snowRow.memberIds) ids.delete(id);
  }
  ids.delete('avalanche');
  if (ids.has('parking')) ids.add('fishing_parking');
  ids.add('photos');
  ids.add('pins');
  for (const activity of ACTIVITIES) ids.add(unifiedRouteActivityId(activity));
  return ids;
}

/**
 * What `/map` shows on a first visit: the peaks, the mountain forecasts, and the crew's photos and routes. Every other
 * layer is one tap away in the sidebar; starting with all of them on buries the map under dots.
 */
export function starterUnifiedCheckedIds(): Set<string> {
  return new Set(['challenge_peaks', 'places', 'forecast', 'photos', ...ACTIVITIES.map(unifiedRouteActivityId)]);
}

/** Same rows on in both sets, whatever the order. */
export function sameCheckedIds(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  return a.size === b.size && [...a].every((id) => b.has(id));
}

/**
 * Restore unified legend toggles from storage or URL ids.
 * `saved === null` means nothing was stored yet — use first-visit defaults.
 * An empty array means the user turned every row off.
 */
export function loadUnifiedLegendCheckedIds(
  saved: readonly string[] | null,
  dynamicCommunityIds: Iterable<string>,
  communityObjects: MapObject[] = [],
): Set<string> {
  const defaults = defaultUnifiedCheckedIds(dynamicCommunityIds);
  if (saved === null) return defaults;
  if (saved.length === 0) return new Set();
  const migrated = migrateUnifiedLegendCheckedIds(saved, communityObjects);
  const valid = unifiedLegendValidIds(dynamicCommunityIds);
  const filtered = [...migrated].filter((id) => valid.has(id));
  const chosen = filtered.length > 0 ? new Set(filtered) : new Set<string>();
  if (chosen.has('places')) chosen.add('forecast');
  if (chosen.has('parking')) chosen.add('fishing_parking');
  return chosen;
}