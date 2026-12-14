import type { Map as MlMap } from 'maplibre-gl';
import type { MapLegendGroupId, MapLegendToggle } from '@/lib/maps/objects/types';
import {
  BACKCOUNTRY_AT_TRAIL_LAYER,
  BACKCOUNTRY_BOUNDARY_LAYER,
  BACKCOUNTRY_PUBLIC_LAND_LAYER,
  BACKCOUNTRY_TRAIL_LAYER,
  BACKCOUNTRY_COMMUNITY_OTHER_POINTS_HIT_LAYER,
  BACKCOUNTRY_COMMUNITY_OTHER_POINTS_LAYER,
  BACKCOUNTRY_LEGEND_ENTRIES,
  BACKCOUNTRY_POINT_KINDS,
  type BackcountryLegendEntry,
  type BackcountryLegendEntryId,
} from './backcountry-meta';

export type BackcountryLegendGroupId = 'trails' | 'land' | 'sites';

export const BACKCOUNTRY_LEGEND_GROUPS: {
  id: BackcountryLegendGroupId;
  label: string;
  defaultOn: boolean;
  entryIds: Array<BackcountryLegendEntry['id']>;
}[] = [
  {
    id: 'trails',
    label: 'Trails',
    defaultOn: false,
    entryIds: ['trails'],
  },
  {
    id: 'land',
    label: 'Public land',
    defaultOn: true,
    entryIds: ['public_land'],
  },
  {
    id: 'sites',
    label: 'Sites',
    defaultOn: true,
    entryIds: ['shelter', 'hut', 'campsite', 'firetower', 'trailhead', 'parking', 'vista', 'water_source'],
  },
];

/** The MapLibre layers a legend row shows and hides. The sites rows are not layers: see `backcountrySiteKindsOn`. */
export function backcountryLegendLayerIds(entryId: string): string[] {
  if (entryId === 'trails') return [BACKCOUNTRY_TRAIL_LAYER, BACKCOUNTRY_AT_TRAIL_LAYER];
  if (entryId === 'public_land') return [BACKCOUNTRY_PUBLIC_LAND_LAYER];
  if (entryId === 'park_boundary') return [BACKCOUNTRY_BOUNDARY_LAYER];
  return [];
}

function standaloneLegendEntry(entryId: string): boolean {
  return entryId === 'park_boundary' || entryId === 'other_member_pins';
}

/** Whether a legend row is really on: the row and its group are both checked. */
export function backcountryEntryOn(enabled: ReadonlySet<MapLegendGroupId>, entryId: BackcountryLegendEntryId): boolean {
  if (standaloneLegendEntry(entryId)) return enabled.has(entryId);
  const group = BACKCOUNTRY_LEGEND_GROUPS.find((row) => row.entryIds.includes(entryId));
  return enabled.has(entryId) && (group ? enabled.has(`group:${group.id}`) : true);
}

/** The site kinds (lean-to, hut, campsite, fire tower, trailhead, parking, vista) whose rows are on. */
export function backcountrySiteKindsOn(enabled: ReadonlySet<MapLegendGroupId>): Set<string> {
  return new Set(BACKCOUNTRY_POINT_KINDS.filter((kind) => backcountryEntryOn(enabled, kind)));
}

export function defaultBackcountryLegendEnabled(): Set<MapLegendGroupId> {
  const enabled = new Set<MapLegendGroupId>();
  for (const group of BACKCOUNTRY_LEGEND_GROUPS) {
    if (group.defaultOn) {
      enabled.add(`group:${group.id}`);
      for (const entryId of group.entryIds) enabled.add(entryId);
    }
  }
  // Park boundaries were always visible before this row existed; default on (toggle still under More).
  enabled.add('park_boundary');
  return enabled;
}

export function backcountryLegendToggles(
  counts: Readonly<Record<string, number>>,
  enabled: ReadonlySet<MapLegendGroupId>,
): Array<{ group: BackcountryLegendGroupId; label: string; toggles: MapLegendToggle[] }> {
  return BACKCOUNTRY_LEGEND_GROUPS.map((group) => {
    const groupId = `group:${group.id}` as MapLegendGroupId;
    const entries = BACKCOUNTRY_LEGEND_ENTRIES.filter((e) => group.entryIds.includes(e.id));
    const childToggles: MapLegendToggle[] = entries.map((entry) => ({
      id: entry.id,
      label: entry.label,
      count: counts[entry.id] ?? 0,
      enabled: enabled.has(entry.id) && enabled.has(groupId),
    }));
    const groupCount = childToggles.reduce((sum, row) => sum + row.count, 0);
    return {
      group: group.id,
      label: group.label,
      toggles: [
        {
          id: groupId,
          label: group.label,
          count: groupCount,
          enabled: enabled.has(groupId),
        },
        ...childToggles,
      ],
    };
  });
}

export function toggleBackcountryLegend(
  enabled: ReadonlySet<MapLegendGroupId>,
  id: MapLegendGroupId,
): Set<MapLegendGroupId> {
  const next = new Set(enabled);
  if (id.startsWith('group:')) {
    const groupId = id.slice('group:'.length) as BackcountryLegendGroupId;
    const groupOn = !next.has(id);
    const def = BACKCOUNTRY_LEGEND_GROUPS.find((g) => g.id === groupId);
    if (!def) return next;
    if (groupOn) next.add(id);
    else next.delete(id);
    for (const entryId of def.entryIds) {
      if (groupOn) next.add(entryId);
      else next.delete(entryId);
    }
    return next;
  }
  if (standaloneLegendEntry(id)) {
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  }
  const groupDef = BACKCOUNTRY_LEGEND_GROUPS.find((g) => g.entryIds.includes(id as BackcountryLegendEntryId));
  const entryOn = !next.has(id);
  if (entryOn) {
    next.add(id);
    if (groupDef) next.add(`group:${groupDef.id}`);
  } else {
    next.delete(id);
    if (groupDef) {
      const anyLeft = groupDef.entryIds.some((entryId) => entryId !== id && next.has(entryId));
      if (!anyLeft) next.delete(`group:${groupDef.id}`);
    }
  }
  return next;
}

/**
 * Shows or hides the trail and public land layers. The site points are one clustered layer, so which kinds show is
 * decided by the data given to it (`backcountrySiteKindsOn`); with no kind on the layers are hidden.
 */
export function applyBackcountryLegendVisibility(map: MlMap, enabled: ReadonlySet<MapLegendGroupId>): void {
  for (const entry of BACKCOUNTRY_LEGEND_ENTRIES) {
    const visible = backcountryEntryOn(enabled, entry.id);
    for (const lid of backcountryLegendLayerIds(entry.id)) {
      if (map.getLayer(lid)) {
        map.setLayoutProperty(lid, 'visibility', visible ? 'visible' : 'none');
      }
    }
  }
  const sitesOn = backcountrySiteKindsOn(enabled).size > 0;
  for (const lid of [
    'bannquet-backcountry-points',
    'bannquet-backcountry-points-hit',
    'bannquet-backcountry-community-points',
    'bannquet-backcountry-community-points-hit',
  ]) {
    if (map.getLayer(lid)) {
      map.setLayoutProperty(lid, 'visibility', sitesOn ? 'visible' : 'none');
    }
  }
  const otherOn = enabled.has('other_member_pins');
  for (const lid of [BACKCOUNTRY_COMMUNITY_OTHER_POINTS_LAYER, BACKCOUNTRY_COMMUNITY_OTHER_POINTS_HIT_LAYER]) {
    if (map.getLayer(lid)) {
      map.setLayoutProperty(lid, 'visibility', otherOn ? 'visible' : 'none');
    }
  }
}

export function backcountryLegendCountsFromLoad(
  gisCounts: Readonly<Record<string, number>>,
  communityCounts?: Readonly<Record<string, number>>,
): Record<string, number> {
  const out: Record<string, number> = {};
  out.trails = (gisCounts.trail ?? 0) + (gisCounts.at_trail ?? 0);
  out.public_land = gisCounts.public_land ?? 0;
  out.park_boundary = gisCounts.park_boundary ?? 0;
  out.other_member_pins = communityCounts?.member_other ?? 0;
  for (const kind of BACKCOUNTRY_POINT_KINDS) {
    out[kind] = (gisCounts[kind] ?? 0) + (communityCounts?.[kind] ?? 0);
  }
  return out;
}