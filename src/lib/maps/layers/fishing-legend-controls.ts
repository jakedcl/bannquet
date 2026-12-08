import {
  DEPTH_NOAA_LAYER,
  DEPTH_NH_FILLS_LAYER,
  DEPTH_NH_LINES_LAYER,
  DEPTH_VT_LABELS,
  DEPTH_VT_POINTS,
} from '@/lib/maps/map-depth';
import type { MapLegendGroupId, MapLegendToggle } from '@/lib/maps/objects/types';
import type { Map as MlMap } from 'maplibre-gl';
import type { FishingGisKind } from '@/lib/fishing/fishing-gis-types';
import {
  FISHING_LEGEND_ENTRIES,
  FISHING_PARKING_LAYER,
  type FishingLegendEntry,
  type FishingLegendGroup,
  gisLayerId,
  layerId,
  fishingLegendByGroup,
} from './fishing-meta';

/** Legend rows shown in the UI (trimmed from the full paint catalog). */
export const FISHING_LEGEND_UI_ENTRIES: FishingLegendEntry[] = FISHING_LEGEND_ENTRIES.filter(
  (entry) => entry.id !== 'stocking',
);

const DEPTH_LAYERS = [DEPTH_NOAA_LAYER, DEPTH_NH_LINES_LAYER, DEPTH_NH_FILLS_LAYER, DEPTH_VT_POINTS, DEPTH_VT_LABELS];

const GIS_KIND_BY_LEGEND: Record<string, string | string[]> = {
  trout_stream: 'trout_stream',
  wild_trout_stream: 'wild_trout_stream',
  trout_reproduction: 'trout_reproduction',
  best_fishing: ['best_fishing_stream', 'best_fishing_lake'],
  wild_trout: 'wild_trout',
  special_regulation: ['special_regulation', 'special_regulation_lake'],
  restricted_stream: ['restricted_stream', 'restricted_lake'],
  pfr_access: 'pfr_access',
  streambank_fishing: 'streambank_fishing',
  stocked_water: 'stocked_water',
  stocking_planned: 'stocking_planned',
  stocked_stream: 'stocked_stream',
  stocked_lake: 'stocked_lake',
  kids_pond: 'kids_pond',
  lake_cold: 'lake_guide',
  lake_warm: 'lake_guide',
  lake_mixed: 'lake_guide',
  fishing_access: 'fishing_access',
  fishing_pier: 'fishing_pier',
  family_fishing: 'family_fishing',
  fishing_facility: 'fishing_facility',
  coastal_access: 'coastal_access',
  fish_consumption_advisory: ['fish_consumption_advisory', 'fish_consumption_advisory-fill'],
  ocean_fishing_area: 'ocean_fishing_area',
  artificial_reef: 'artificial_reef',
  tide_station: 'tide_station',
  harbor_met: 'harbor_met',
  harbor_water_level: 'harbor_water_level',
  usgs_flow: 'usgs_flow',
};

export function fishingLegendLayerIds(entryId: string): string[] {
  if (entryId === 'river') return [layerId('River')];
  if (entryId === 'lake') return [layerId('Lake')];
  if (entryId === 'depth') return DEPTH_LAYERS;
  if (entryId === 'parking') return [FISHING_PARKING_LAYER];
  const kinds = GIS_KIND_BY_LEGEND[entryId];
  if (!kinds) return [];
  const list = Array.isArray(kinds) ? kinds : [kinds];
  return list.map((kind) => {
    if (kind.endsWith('-fill')) return `${gisLayerId(kind.replace('-fill', '') as FishingGisKind)}-fill`;
    return gisLayerId(kind as FishingGisKind);
  });
}

export function fishingLegendGroupForEntry(entryId: string): FishingLegendGroup | null {
  return FISHING_LEGEND_UI_ENTRIES.find((e) => e.id === entryId)?.group ?? null;
}

const DEFAULT_ON_GROUPS = new Set<FishingLegendGroup>(['conditions', 'access', 'lakes']);

export function defaultFishingLegendEnabled(): Set<MapLegendGroupId> {
  const enabled = new Set<MapLegendGroupId>();
  for (const entry of FISHING_LEGEND_UI_ENTRIES) {
    if (DEFAULT_ON_GROUPS.has(entry.group)) {
      enabled.add(entry.id);
      enabled.add(`group:${entry.group}`);
    }
  }
  return enabled;
}

export function fishingLegendToggles(
  counts: Readonly<Record<string, number>>,
  enabled: ReadonlySet<MapLegendGroupId>,
): Array<{ group: FishingLegendGroup; label: string; toggles: MapLegendToggle[] }> {
  const groups = fishingLegendByGroup(FISHING_LEGEND_UI_ENTRIES);
  return groups.map((group) => {
    const groupId = `group:${group.id}` as MapLegendGroupId;
    const childToggles: MapLegendToggle[] = group.entries.map((entry) => ({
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

export function toggleFishingLegend(
  enabled: ReadonlySet<MapLegendGroupId>,
  id: MapLegendGroupId,
): Set<MapLegendGroupId> {
  const next = new Set(enabled);
  if (id.startsWith('group:')) {
    const group = id.slice('group:'.length) as FishingLegendGroup;
    const groupOn = !next.has(id);
    if (groupOn) next.add(id);
    else next.delete(id);
    for (const entry of FISHING_LEGEND_UI_ENTRIES) {
      if (entry.group !== group) continue;
      if (groupOn) next.add(entry.id);
      else next.delete(entry.id);
    }
    return next;
  }
  const group = fishingLegendGroupForEntry(id);
  const entryOn = !next.has(id);
  if (entryOn) {
    next.add(id);
    if (group) next.add(`group:${group}`);
  } else {
    next.delete(id);
    if (group) {
      const anyLeft = FISHING_LEGEND_UI_ENTRIES.some(
        (entry) => entry.group === group && entry.id !== id && next.has(entry.id),
      );
      if (!anyLeft) next.delete(`group:${group}`);
    }
  }
  return next;
}

/** GIS / gauge counts keyed by legend entry id for the layers menu. */
export function applyFishingLegendVisibility(map: MlMap, enabled: ReadonlySet<MapLegendGroupId>): void {
  const lakeGuideOn =
    (enabled.has('lake_cold') || enabled.has('lake_warm') || enabled.has('lake_mixed'))
    && enabled.has('group:lakes');
  const lakeLayer = gisLayerId('lake_guide');
  if (map.getLayer(lakeLayer)) {
    map.setLayoutProperty(lakeLayer, 'visibility', lakeGuideOn ? 'visible' : 'none');
  }

  for (const entry of FISHING_LEGEND_UI_ENTRIES) {
    if (['lake_cold', 'lake_warm', 'lake_mixed'].includes(entry.id)) continue;
    const visible = enabled.has(entry.id) && enabled.has(`group:${entry.group}`);
    for (const lid of fishingLegendLayerIds(entry.id)) {
      if (lid === lakeLayer) continue;
      if (map.getLayer(lid)) {
        map.setLayoutProperty(lid, 'visibility', visible ? 'visible' : 'none');
      }
    }
  }
  const pointOn = FISHING_LEGEND_UI_ENTRIES.some((entry) => {
    if (!GIS_KIND_BY_LEGEND[entry.id]) return false;
    return enabled.has(entry.id) && enabled.has(`group:${entry.group}`);
  });
  for (const lid of [
    'bannquet-fishing-gis-points',
    'bannquet-fishing-gis-clusters',
    'bannquet-fishing-gis-cluster-count',
  ]) {
    if (map.getLayer(lid)) {
      map.setLayoutProperty(lid, 'visibility', pointOn ? 'visible' : 'none');
    }
  }
}

export function fishingLegendCountsFromGis(
  gisCounts: Readonly<Record<string, number>>,
  placeCounts: { river: number; lake: number; stocking: number; parking: number },
): Record<string, number> {
  const out: Record<string, number> = {};
  out.river = placeCounts.river;
  out.lake = placeCounts.lake;
  out.parking = placeCounts.parking;
  out.stocking = placeCounts.stocking;
  out.kids_pond = gisCounts.kids_pond ?? 0;
  for (const [legendId, kinds] of Object.entries(GIS_KIND_BY_LEGEND)) {
    const list = Array.isArray(kinds) ? kinds : [kinds];
    out[legendId] = list.reduce((sum, kind) => sum + (gisCounts[kind.replace('-fill', '')] ?? 0), 0);
  }
  return out;
}
