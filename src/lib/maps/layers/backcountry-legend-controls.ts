import type { Map as MlMap } from 'maplibre-gl';
import type { MapLegendGroupId, MapLegendToggle } from '@/lib/maps/objects/types';
import type { BackcountryKind } from '@/lib/backcountry/types';
import {
  BACKCOUNTRY_AT_TRAIL_LAYER,
  BACKCOUNTRY_PUBLIC_LAND_LAYER,
  BACKCOUNTRY_TRAIL_LAYER,
  BACKCOUNTRY_LEGEND_ENTRIES,
  BACKCOUNTRY_POINT_KINDS,
  pointLayerId,
  type BackcountryLegendEntry,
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
    entryIds: ['trail', 'at_trail'],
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
    entryIds: ['shelter', 'hut', 'campsite', 'firetower', 'trailhead', 'parking', 'vista'],
  },
];

export function backcountryLegendLayerIds(entryId: string): string[] {
  if (entryId === 'trail') return [BACKCOUNTRY_TRAIL_LAYER];
  if (entryId === 'at_trail') return [BACKCOUNTRY_AT_TRAIL_LAYER];
  if (entryId === 'public_land') return [BACKCOUNTRY_PUBLIC_LAND_LAYER];
  if ((BACKCOUNTRY_POINT_KINDS as readonly string[]).includes(entryId)) {
    return [pointLayerId(entryId as (typeof BACKCOUNTRY_POINT_KINDS)[number])];
  }
  return [];
}

export function defaultBackcountryLegendEnabled(): Set<MapLegendGroupId> {
  const enabled = new Set<MapLegendGroupId>();
  for (const group of BACKCOUNTRY_LEGEND_GROUPS) {
    if (group.defaultOn) {
      enabled.add(`group:${group.id}`);
      for (const entryId of group.entryIds) enabled.add(entryId);
    }
  }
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
  const groupDef = BACKCOUNTRY_LEGEND_GROUPS.find((g) => g.entryIds.includes(id as BackcountryKind | 'public_land'));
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

export function applyBackcountryLegendVisibility(map: MlMap, enabled: ReadonlySet<MapLegendGroupId>): void {
  for (const entry of BACKCOUNTRY_LEGEND_ENTRIES) {
    const group = BACKCOUNTRY_LEGEND_GROUPS.find((row) => row.entryIds.includes(entry.id));
    const visible = enabled.has(entry.id) && (group ? enabled.has(`group:${group.id}`) : true);
    for (const lid of backcountryLegendLayerIds(entry.id)) {
      if (map.getLayer(lid)) {
        map.setLayoutProperty(lid, 'visibility', visible ? 'visible' : 'none');
      }
    }
  }
  const sitesOn = BACKCOUNTRY_LEGEND_GROUPS.find((group) => group.id === 'sites')!.entryIds.some(
    (entryId) => enabled.has(entryId) && enabled.has('group:sites'),
  );
  for (const lid of [
    'bannquet-backcountry-points',
    'bannquet-backcountry-points-clusters',
    'bannquet-backcountry-points-count',
  ]) {
    if (map.getLayer(lid)) {
      map.setLayoutProperty(lid, 'visibility', sitesOn ? 'visible' : 'none');
    }
  }
}

export function backcountryLegendCountsFromLoad(
  gisCounts: Readonly<Record<string, number>>,
): Record<string, number> {
  const out: Record<string, number> = {};
  out.trail = gisCounts.trail ?? 0;
  out.at_trail = gisCounts.at_trail ?? 0;
  out.public_land = gisCounts.public_land ?? gisCounts.park_boundary ?? 0;
  for (const kind of BACKCOUNTRY_POINT_KINDS) {
    out[kind] = gisCounts[kind] ?? 0;
  }
  return out;
}