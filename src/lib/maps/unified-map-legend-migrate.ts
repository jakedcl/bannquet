import { ACTIVITIES, ACTIVITY_META, MAP_GROUPS, type Activity, type MapGroup } from '@/lib/activities';
import { FISHING_LEGEND_ROWS, fishingLegendRowEntries } from '@/lib/maps/layers/fishing-meta';
import { isFishingLegendRowId } from '@/lib/maps/layers/fishing-legend-controls';
import { communityPinChips } from '@/lib/maps/community-map-legend';
import { emptyFilters } from '@/lib/maps/map-explore';
import type { MapObject } from '@/lib/maps/objects/types';
import { mapLayerRegistryEntry } from '@/lib/maps/registry';
export const UNIFIED_ROUTE_ACTIVITY_PREFIX = 'route-activity:';

const LEGACY_AVALANCHE_ROW_ID = 'avalanche-unified';
const LEGACY_OCEAN_ROW_ID = 'ocean';
const LEGACY_AVALANCHE_MEMBER_IDS = ['snow', 'lsr-snow', 'avg-guidance', 'avalanche'] as const;
const LEGACY_OCEAN_MEMBER_IDS = [
  'tide_station',
  'harbor_met',
  'harbor_water_level',
  'ocean_fishing_area',
  'artificial_reef',
] as const;

export function unifiedRouteActivityId(activity: Activity): string {
  return `${UNIFIED_ROUTE_ACTIVITY_PREFIX}${activity}`;
}

const GROUP_TO_ACTIVITIES: Record<MapGroup, Activity[]> = {
  foot: ['hike', 'walk'],
  run: ['run', 'trail_run'],
  bike: ['bike'],
  snow: ['ski', 'snowboard'],
};

/** Expand bundled fishing row ids to catalog entry ids for unified legend storage. */
export function migrateUnifiedFishingCheckedIds(checked: readonly string[]): string[] {
  const out = new Set<string>();
  for (const id of checked) {
    if (isFishingLegendRowId(id)) {
      for (const entry of fishingLegendRowEntries(id)) out.add(entry.id);
      continue;
    }
    out.add(id);
  }
  return [...out];
}

/** route-group:* → individual route-activity:* toggles. */
export function migrateUnifiedCommunityCheckedIds(checked: readonly string[]): string[] {
  const out = new Set<string>();
  for (const id of checked) {
    if (id.startsWith('route-group:')) {
      const group = id.slice('route-group:'.length) as MapGroup;
      for (const activity of GROUP_TO_ACTIVITIES[group] ?? []) out.add(unifiedRouteActivityId(activity));
      continue;
    }
    if (id === 'routes') {
      for (const activity of ACTIVITIES) out.add(unifiedRouteActivityId(activity));
      continue;
    }
    out.add(id);
  }
  return [...out];
}

/** Remap old topic group names in saved storage (Mountains→Weather, Land→Backcountry). */
export function migrateUnifiedRegistryTopic(id: string): string {
  const entry = mapLayerRegistryEntry(id);
  if (!entry) return id;
  return entry.id;
}

export function migrateUnifiedLegendCheckedIds(
  saved: readonly string[],
  communityObjects: MapObject[] = [],
): Set<string> {
  let ids = [...saved];
  if (ids.some(isFishingLegendRowId)) ids = migrateUnifiedFishingCheckedIds(ids);
  if (ids.some((id) => id.startsWith('route-group:') || id === 'routes')) {
    ids = migrateUnifiedCommunityCheckedIds(ids);
  }
  if (ids.includes('pins') && communityObjects.length > 0) {
    ids = ids.filter((id) => id !== 'pins');
    for (const chip of communityPinChips(communityObjects, emptyFilters)) ids.push(chip.id);
  }
  const out = new Set(ids);

  if (out.has(LEGACY_AVALANCHE_ROW_ID)) {
    out.delete(LEGACY_AVALANCHE_ROW_ID);
    for (const member of LEGACY_AVALANCHE_MEMBER_IDS) out.add(member);
  }

  if (out.has(LEGACY_OCEAN_ROW_ID)) {
    out.delete(LEGACY_OCEAN_ROW_ID);
    for (const member of LEGACY_OCEAN_MEMBER_IDS) out.add(member);
  }

  return out;
}

export function routeActivityLabel(activity: Activity): string {
  return ACTIVITY_META[activity].label;
}