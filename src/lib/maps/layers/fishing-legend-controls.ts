import {
  DEPTH_NOAA_LAYER,
  DEPTH_NH_FILLS_LAYER,
  DEPTH_NH_LINES_LAYER,
  DEPTH_VT_LABELS,
  DEPTH_VT_POINTS,
} from '@/lib/maps/map-depth';
import type { MapLegendGroupId, MapLegendToggle } from '@/lib/maps/objects/types';
import type { Map as MlMap } from 'maplibre-gl';
import { FISHING_GIS_KINDS, type FishingGisKind } from '@/lib/fishing/fishing-gis-types';
import {
  FISHING_GIS_POINT_KINDS,
  FISHING_GIS_POINTS_HIT_LAYER,
  FISHING_GIS_POINTS_LAYER,
  FISHING_LEGEND_ENTRIES,
  FISHING_LEGEND_ROWS,
  FISHING_PARKING_LAYER,
  FISHING_COMMUNITY_PUTIN_LAYER,
  type FishingLegendRowId,
  fishingLegendRowEntries,
  fishingLegendRowForEntry,
  gisLayerId,
  layerId,
} from './fishing-meta';
import { fishingStaticStationLayerIdsForKind } from '@/lib/maps/fishing-static-water-stations-layer';

const DEPTH_LAYERS = [DEPTH_NOAA_LAYER, DEPTH_NH_LINES_LAYER, DEPTH_NH_FILLS_LAYER, DEPTH_VT_POINTS, DEPTH_VT_LABELS];

/**
 * Which GIS kinds a catalog entry draws. A `-fill` suffix names the polygon layer of a kind that is also drawn as
 * points (fish consumption advisories). Entries that are not here draw from the place sources (`river`, `lake`,
 * `parking`) or the depth basemap (`depth`).
 */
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
  boat_launch: ['boat_launch', 'fishing_access'],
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

const ROW_IDS = new Set<string>(FISHING_LEGEND_ROWS.map((row) => row.id));
const CATALOG_ENTRY_IDS = new Set<string>(FISHING_LEGEND_ENTRIES.map((entry) => entry.id));

export function isFishingCatalogEntryId(id: string): boolean {
  return CATALOG_ENTRY_IDS.has(id);
}

/** Row id or catalog entry id can switch layers on the unified map. */
export function isFishingEntryEnabled(enabled: ReadonlySet<MapLegendGroupId>, entryId: string): boolean {
  if (enabled.has(entryId)) return true;
  const row = fishingLegendRowForEntry(entryId);
  return row != null && enabled.has(row);
}

function gisKindsOf(entryId: string): string[] {
  const kinds = GIS_KIND_BY_LEGEND[entryId];
  if (!kinds) return [];
  return (Array.isArray(kinds) ? kinds : [kinds]).map((kind) => kind.replace('-fill', ''));
}

/** MapLibre layer ids behind one catalog entry (the paint catalog behind the legend rows). */
export function fishingLegendLayerIds(entryId: string): string[] {
  if (entryId === 'river') return [layerId('River')];
  if (entryId === 'lake') return [layerId('Lake')];
  if (entryId === 'stocking') return [layerId('Stocking')];
  if (entryId === 'depth') return DEPTH_LAYERS;
  if (entryId === 'parking') return [FISHING_PARKING_LAYER];
  if (entryId === 'community_put_in') return [FISHING_COMMUNITY_PUTIN_LAYER];
  if (entryId === 'tide_station') return fishingStaticStationLayerIdsForKind('tide_station');
  if (entryId === 'harbor_met') return fishingStaticStationLayerIdsForKind('harbor_met');
  if (entryId === 'harbor_water_level') return fishingStaticStationLayerIdsForKind('harbor_water_level');
  const kinds = GIS_KIND_BY_LEGEND[entryId];
  if (!kinds) return [];
  const list = Array.isArray(kinds) ? kinds : [kinds];
  return list.map((kind) => {
    if (kind.endsWith('-fill')) return `${gisLayerId(kind.replace('-fill', '') as FishingGisKind)}-fill`;
    return gisLayerId(kind as FishingGisKind);
  });
}

/** MapLibre layer ids a legend row switches (the union of its entries'), without repeats. */
export function fishingLegendRowLayerIds(rowId: FishingLegendRowId): string[] {
  return [...new Set(fishingLegendRowEntries(rowId).flatMap((entry) => fishingLegendLayerIds(entry.id)))];
}

/** GIS kinds a legend row draws, without repeats. */
export function fishingLegendRowGisKinds(rowId: FishingLegendRowId): FishingGisKind[] {
  const kinds = fishingLegendRowEntries(rowId).flatMap((entry) => gisKindsOf(entry.id));
  return [...new Set(kinds)] as FishingGisKind[];
}

/** The legend row that controls a GIS kind, or null for a kind no row draws. */
export function fishingLegendRowForGisKind(kind: FishingGisKind): FishingLegendRowId | null {
  // Parking features are merged into one parking layer, which the `parking` entry (Get on the water) switches.
  if (kind === 'dec_parking') return fishingLegendRowForEntry('parking');
  for (const row of FISHING_LEGEND_ROWS) {
    if (fishingLegendRowGisKinds(row.id).includes(kind)) return row.id;
  }
  return null;
}

/** Every GIS kind a row draws as a clustered point. */
export function fishingVisiblePointKinds(enabled: ReadonlySet<MapLegendGroupId>): FishingGisKind[] {
  const catalogMode = [...enabled].some((id) => CATALOG_ENTRY_IDS.has(id));
  return FISHING_GIS_POINT_KINDS.filter((kind) => {
    const row = fishingLegendRowForGisKind(kind);
    if (row == null) return false;
    if (!catalogMode) return enabled.has(row);
    const entries = fishingLegendRowEntries(row).filter((entry) => gisKindsOf(entry.id).includes(kind));
    if (entries.length === 0) return enabled.has(row);
    return entries.some((entry) => isFishingEntryEnabled(enabled, entry.id));
  });
}

export function defaultFishingLegendEnabled(): Set<MapLegendGroupId> {
  return new Set(FISHING_LEGEND_ROWS.filter((row) => row.defaultOn).map((row) => row.id));
}

export function isFishingLegendRowId(id: string): id is FishingLegendRowId {
  return ROW_IDS.has(id);
}

/** Rows for the layers menu that older map screens build; one section, one switch per row. */
export function fishingLegendToggles(
  counts: Readonly<Record<string, number>>,
  enabled: ReadonlySet<MapLegendGroupId>,
): Array<{ group: string; label: string; toggles: MapLegendToggle[] }> {
  return [
    {
      group: 'fishing',
      label: 'Fishing',
      toggles: FISHING_LEGEND_ROWS.map((row) => ({
        id: row.id,
        label: row.label,
        count: counts[row.id] ?? 0,
        enabled: enabled.has(row.id),
      })),
    },
  ];
}

export function toggleFishingLegend(
  enabled: ReadonlySet<MapLegendGroupId>,
  id: MapLegendGroupId,
): Set<MapLegendGroupId> {
  const next = new Set(enabled);
  if (!isFishingLegendRowId(id)) return next;
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

/**
 * Show or hide every MapLibre layer a row controls. The shared point layers (points, clusters, cluster count) show
 * while any point kind is on; which kinds are drawn is decided by the data the layer gets (see `fishing.ts`).
 */
export function applyFishingLegendVisibility(map: MlMap, enabled: ReadonlySet<MapLegendGroupId>): void {
  const catalogMode = [...enabled].some((id) => CATALOG_ENTRY_IDS.has(id));
  if (!catalogMode) {
    for (const row of FISHING_LEGEND_ROWS) {
      const visible = enabled.has(row.id);
      for (const lid of fishingLegendRowLayerIds(row.id)) {
        if (map.getLayer(lid)) map.setLayoutProperty(lid, 'visibility', visible ? 'visible' : 'none');
      }
    }
  } else {
    const layerIds = new Set<string>(
      FISHING_LEGEND_ENTRIES.flatMap((entry) => fishingLegendLayerIds(entry.id)),
    );
    for (const lid of layerIds) {
      if (map.getLayer(lid)) map.setLayoutProperty(lid, 'visibility', 'none');
    }
    for (const entry of FISHING_LEGEND_ENTRIES) {
      if (!isFishingEntryEnabled(enabled, entry.id)) continue;
      for (const lid of fishingLegendLayerIds(entry.id)) {
        if (map.getLayer(lid)) map.setLayoutProperty(lid, 'visibility', 'visible');
      }
    }
  }
  const pointOn = fishingVisiblePointKinds(enabled).length > 0;
  for (const lid of [FISHING_GIS_POINTS_LAYER, FISHING_GIS_POINTS_HIT_LAYER]) {
    if (map.getLayer(lid)) {
      map.setLayoutProperty(lid, 'visibility', pointOn ? 'visible' : 'none');
    }
  }
}

/** Row counts for the legend: GIS features plus the place and parking pins each row draws. */
export function fishingLegendCountsFromGis(
  gisCounts: Readonly<Record<string, number>>,
  placeCounts: { river: number; lake: number; stocking: number; parking: number; putIns: number },
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const row of FISHING_LEGEND_ROWS) {
    let total = 0;
    for (const kind of fishingLegendRowGisKinds(row.id)) total += gisCounts[kind] ?? 0;
    for (const entry of fishingLegendRowEntries(row.id)) {
      if (entry.id === 'river') total += placeCounts.river;
      if (entry.id === 'lake') total += placeCounts.lake;
      if (entry.id === 'stocking') total += placeCounts.stocking;
      if (entry.id === 'parking') total += placeCounts.parking;
      if (entry.id === 'community_put_in') total += placeCounts.putIns;
    }
    out[row.id] = total;
  }
  return out;
}

export function fishingLegendCountsForEnabled(
  enabled: ReadonlySet<MapLegendGroupId>,
  gisCounts: Readonly<Record<string, number>>,
  placeCounts: { river: number; lake: number; stocking: number; parking: number; putIns: number },
): Record<string, number> {
  const catalogMode = [...enabled].some((id) => CATALOG_ENTRY_IDS.has(id));
  return catalogMode
    ? fishingLegendEntryCountsFromGis(gisCounts, placeCounts)
    : fishingLegendCountsFromGis(gisCounts, placeCounts);
}

/** Per-catalog-entry counts for the unified map legend. */
export function fishingLegendEntryCountsFromGis(
  gisCounts: Readonly<Record<string, number>>,
  placeCounts: { river: number; lake: number; stocking: number; parking: number; putIns: number },
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const entry of FISHING_LEGEND_ENTRIES) {
    let total = 0;
    for (const kind of gisKindsOf(entry.id)) total += gisCounts[kind] ?? 0;
    if (entry.id === 'river') total += placeCounts.river;
    if (entry.id === 'lake') total += placeCounts.lake;
    if (entry.id === 'stocking') total += placeCounts.stocking;
    if (entry.id === 'parking') total += placeCounts.parking;
    if (entry.id === 'community_put_in') total += placeCounts.putIns;
    out[entry.id] = total;
  }
  return out;
}

/** GIS kinds that no catalog entry names: they are drawn by something else (parking) or are always drawn. */
export const FISHING_GIS_KINDS_WITHOUT_ROW: FishingGisKind[] = FISHING_GIS_KINDS.filter(
  (kind) => fishingLegendRowForGisKind(kind) == null,
);
