import { MAP_ZOOM } from '@/lib/maps/map-zoom';
import type { FreshwaterKind } from '@/lib/fishing/map-places';
import type { DataDrivenPropertyValueSpecification } from 'maplibre-gl';
import { FISHING_GIS_KINDS, type FishingGisKind } from '@/lib/fishing/fishing-gis-types';
import { WATER_PIN_COLOR } from '@/lib/fishing/water-places';

import {
  FISHING_LEGEND_ENTRIES,
  FISHING_LEGEND_ROWS,
  type FishingLegendEntry,
  type FishingLegendRow,
  type FishingLegendRowId,
} from '@/lib/maps/registry/derive-fishing';

const TROUT_STREAM_COLOR = '#2d6a4f';
const SPECIAL_REG_COLOR = '#9a2d2d';
const RESTRICTED_COLOR = '#8a4a2a';
const PFR_ACCESS_COLOR = '#7a9e6a';
const STREAMBANK_COLOR = '#5a8a6a';
const WILD_TROUT_COLOR = '#3d6b4a';
const BOAT_LAUNCH_COLOR = '#1a6b8a';
const FISHING_PIER_COLOR = '#4a4a6a';
const FISHING_ACCESS_COLOR = '#2a5a6e';
const STOCKED_LINE_COLOR = '#c45c26';
const STOCKED_LAKE_COLOR = '#d4782e';
const REPRODUCTION_COLOR = '#6a9a6a';
const BEST_FISHING_COLOR = '#b8902a';
const PLANNED_STOCKING_COLOR = '#d4782e';
const FAMILY_FISHING_COLOR = '#a05a7a';
const FACILITY_COLOR = '#7a6a5a';
const COASTAL_ACCESS_COLOR = '#2a4a6e';
const ADVISORY_COLOR = '#8a6a4a';
const OCEAN_AREA_COLOR = '#1a4a6a';
const REEF_COLOR = '#2a5a7a';
const TIDE_STATION_COLOR = '#3a6a7a';
const HARBOR_MET_COLOR = '#4a6a8a';
const HARBOR_WATER_LEVEL_COLOR = '#2a5a7a';
const USGS_EXTRA_FLOW_COLOR = '#4a7a5a';
export const LAKE_COLD_COLOR = '#3d6b4a';
export const LAKE_WARM_COLOR = '#6a7a4a';
export const LAKE_MIXED_COLOR = '#4a7a5a';

export type { FishingLegendEntry, FishingLegendRow, FishingLegendRowId };
export { FISHING_LEGEND_ENTRIES, FISHING_LEGEND_ROWS };

export function fishingLegendRowForEntry(entryId: string): FishingLegendRowId | null {
  return FISHING_LEGEND_ENTRIES.find((entry) => entry.id === entryId)?.row ?? null;
}

/** The catalog entries one legend row switches, in catalog order. */
export function fishingLegendRowEntries(rowId: FishingLegendRowId): FishingLegendEntry[] {
  return FISHING_LEGEND_ENTRIES.filter((entry) => entry.row === rowId);
}

const KINDS: FreshwaterKind[] = ['Lake', 'River', 'Stocking'];

export const FISHING_PARKING_LAYER = 'bannquet-fishing-parking';
export const FISHING_PARKING_SOURCE = 'bannquet-fishing-parking-src';
export const FISHING_COMMUNITY_PUTIN_LAYER = 'bannquet-fishing-community-put-in';
export const FISHING_COMMUNITY_PUTIN_SOURCE = 'bannquet-fishing-community-put-in-src';

const TROUT_LINE_KINDS = new Set<FishingGisKind>([
  'trout_stream',
  'wild_trout_stream',
  'trout_reproduction',
]);

/** Line width for GIS trout layers; thicker at low zoom so streams read when zoomed out. */
export function fishingGisLineWidth(kind: FishingGisKind): DataDrivenPropertyValueSpecification<number> {
  if (kind === 'trout_reproduction') {
    return ['interpolate', ['linear'], ['zoom'], 0, 1, 10, 1.6, 11, 0.6, 14, 1.6];
  }
  if (TROUT_LINE_KINDS.has(kind)) {
    return ['interpolate', ['linear'], ['zoom'], 0, 1.2, 10, 2.2, 14, 2.5];
  }
  return ['interpolate', ['linear'], ['zoom'], 10, 1, 14, 2.5];
}

export const FISHING_GIS_LINE_KINDS: FishingGisKind[] = [
  'trout_reproduction',
  'trout_stream',
  'special_regulation',
  'restricted_stream',
  'stocked_stream',
  'wild_trout_stream',
  'best_fishing_stream',
];

export const FISHING_GIS_FILL_KINDS: FishingGisKind[] = [
  'lake_guide',
  'pfr_access',
  'special_regulation_lake',
  'restricted_lake',
  'wild_trout',
  'streambank_fishing',
  'stocked_lake',
  'ocean_fishing_area',
  'artificial_reef',
  'fish_consumption_advisory',
];

export const FISHING_GIS_POINT_KINDS: FishingGisKind[] = [
  'boat_launch',
  'fishing_pier',
  'fishing_access',
  'kids_pond',
  'family_fishing',
  'fishing_facility',
  'stocked_water',
  'stocking_planned',
  'best_fishing_lake',
  'coastal_access',
  'fish_consumption_advisory',
  'tide_station',
  'harbor_met',
  'harbor_water_level',
  'usgs_flow',
];

export const FISHING_KIND_PAINT: Record<FishingGisKind | 'pfr_parking', { color: string; radius?: number; ring?: boolean }> = {
  trout_stream: { color: TROUT_STREAM_COLOR },
  special_regulation: { color: SPECIAL_REG_COLOR },
  special_regulation_lake: { color: SPECIAL_REG_COLOR },
  restricted_stream: { color: RESTRICTED_COLOR },
  restricted_lake: { color: RESTRICTED_COLOR },
  pfr_access: { color: PFR_ACCESS_COLOR },
  streambank_fishing: { color: STREAMBANK_COLOR },
  wild_trout: { color: WILD_TROUT_COLOR },
  stocked_stream: { color: STOCKED_LINE_COLOR },
  stocked_lake: { color: STOCKED_LAKE_COLOR },
  boat_launch: { color: BOAT_LAUNCH_COLOR, radius: 5 },
  fishing_pier: { color: FISHING_PIER_COLOR, radius: 4.5 },
  fishing_access: { color: FISHING_ACCESS_COLOR, radius: 5 },
  kids_pond: { color: WATER_PIN_COLOR.Stocking, radius: 4 },
  family_fishing: { color: FAMILY_FISHING_COLOR, radius: 5 },
  fishing_facility: { color: FACILITY_COLOR, radius: 4 },
  lake_guide: { color: LAKE_MIXED_COLOR },
  stocked_water: { color: STOCKED_LAKE_COLOR, radius: 5 },
  stocking_planned: { color: PLANNED_STOCKING_COLOR, radius: 5, ring: true },
  wild_trout_stream: { color: WILD_TROUT_COLOR },
  trout_reproduction: { color: REPRODUCTION_COLOR },
  best_fishing_stream: { color: BEST_FISHING_COLOR },
  best_fishing_lake: { color: BEST_FISHING_COLOR, radius: 5 },
  dec_parking: { color: WATER_PIN_COLOR.parking, radius: 4 },
  pfr_parking: { color: WATER_PIN_COLOR.parking, radius: 4 },
  coastal_access: { color: COASTAL_ACCESS_COLOR, radius: 5 },
  fish_consumption_advisory: { color: ADVISORY_COLOR, radius: 3.5, ring: true },
  ocean_fishing_area: { color: OCEAN_AREA_COLOR },
  artificial_reef: { color: REEF_COLOR },
  tide_station: { color: TIDE_STATION_COLOR, radius: 4 },
  harbor_met: { color: HARBOR_MET_COLOR, radius: 5 },
  harbor_water_level: { color: HARBOR_WATER_LEVEL_COLOR, radius: 5, ring: true },
  usgs_flow: { color: USGS_EXTRA_FLOW_COLOR, radius: 3 },
};

export const FISHING_POINT_MIN_ZOOM = MAP_ZOOM.render;
export const FISHING_LINE_MIN_ZOOM = MAP_ZOOM.render;
export const FISHING_FILL_MIN_ZOOM = MAP_ZOOM.render;

/** Per-kind draw zoom: none, every kind draws at every zoom. */
export const FISHING_KIND_MIN_ZOOM: Partial<Record<FishingGisKind, number>> = {};

export function gisLayerId(kind: FishingGisKind): string {
  return `bannquet-fishing-${kind.replaceAll('_', '-')}`;
}

export function gisSourceId(kind: FishingGisKind): string {
  return `bannquet-fishing-gis-src-${kind.replaceAll('_', '-')}`;
}

export const FISHING_GIS_LAYER_IDS = new Set(
  FISHING_GIS_KINDS.map(gisLayerId),
);

export const FISHING_PLACE_LAYER_IDS = new Set([
  ...KINDS.map((kind) => `bannquet-fishing-${kind.toLowerCase()}`),
  FISHING_PARKING_LAYER,
  FISHING_COMMUNITY_PUTIN_LAYER,
  ...FISHING_GIS_LAYER_IDS,
]);

export { KINDS };

export function sourceId(kind: FreshwaterKind): string {
  return `bannquet-fishing-src-${kind.toLowerCase()}`;
}

export function layerId(kind: FreshwaterKind): string {
  return `bannquet-fishing-${kind.toLowerCase()}`;
}

export const FISHING_GIS_POINTS_LAYER = 'bannquet-fishing-gis-points';
export const FISHING_GIS_POINTS_HIT_LAYER = 'bannquet-fishing-gis-points-hit';

export const FISHING_INTERACTIVE_LAYER_IDS = [
  ...FISHING_GIS_LINE_KINDS.map(gisLayerId),
  ...FISHING_GIS_FILL_KINDS.map(gisLayerId),
  FISHING_GIS_POINTS_LAYER,
  FISHING_GIS_POINTS_HIT_LAYER,
  ...KINDS.map((k) => layerId(k)),
  FISHING_PARKING_LAYER,
  FISHING_COMMUNITY_PUTIN_LAYER,
  'bannquet-fishing-static-tide',
  'bannquet-fishing-static-tide-hit',
  'bannquet-fishing-static-harbor-met',
  'bannquet-fishing-static-harbor-met-hit',
  'bannquet-fishing-static-harbor-wl',
  'bannquet-fishing-static-harbor-wl-hit',
];