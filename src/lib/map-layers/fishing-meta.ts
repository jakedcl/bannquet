import type { FreshwaterKind } from '@/lib/fishing/map-places';
import { FISHING_GIS_KINDS, type FishingGisKind } from '@/lib/fishing/fishing-gis-types';
import { WATER_PIN_COLOR } from '@/lib/fishing/water-places';

const DEPTH_LEGEND_COLOR = '#1a6b8a';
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

export type FishingLegendGroup = 'conditions' | 'access' | 'lakes' | 'trout' | 'picks' | 'regulations' | 'stocking' | 'saltwater';

export const FISHING_LEGEND_GROUPS: { id: FishingLegendGroup; label: string }[] = [
  { id: 'conditions', label: 'Conditions' },
  { id: 'access', label: 'Access' },
  { id: 'lakes', label: 'Lakes & ponds' },
  { id: 'trout', label: 'Trout waters' },
  { id: 'picks', label: 'State picks' },
  { id: 'regulations', label: 'Regulations' },
  { id: 'stocking', label: 'Stocking' },
  { id: 'saltwater', label: 'Saltwater' },
];

export type FishingLegendEntry = {
  id: string;
  label: string;
  color: string;
  group: FishingLegendGroup;
  variant?: 'depth' | 'line' | 'fill' | 'ring';
};

export const FISHING_LEGEND_ENTRIES: FishingLegendEntry[] = [
  { id: 'river', label: 'River gauge', color: WATER_PIN_COLOR.River, group: 'conditions', variant: 'line' },
  { id: 'lake', label: 'Lake', color: WATER_PIN_COLOR.Lake, group: 'conditions' },
  { id: 'depth', label: 'Lake & coastal depth', color: DEPTH_LEGEND_COLOR, group: 'conditions', variant: 'depth' },
  { id: 'fishing_access', label: 'Fishing / boat access', color: FISHING_ACCESS_COLOR, group: 'access' },
  { id: 'fishing_pier', label: 'Fishing pier', color: FISHING_PIER_COLOR, group: 'access' },
  { id: 'parking', label: 'Fishing parking', color: WATER_PIN_COLOR.parking, group: 'access' },
  { id: 'family_fishing', label: 'Family-friendly fishing', color: FAMILY_FISHING_COLOR, group: 'access' },
  { id: 'fishing_facility', label: 'Fish & wildlife facility', color: FACILITY_COLOR, group: 'access' },
  { id: 'lake_cold', label: 'Coldwater lake', color: LAKE_COLD_COLOR, group: 'lakes', variant: 'fill' },
  { id: 'lake_warm', label: 'Warmwater lake', color: LAKE_WARM_COLOR, group: 'lakes', variant: 'fill' },
  { id: 'lake_mixed', label: 'Cold and warm lake', color: LAKE_MIXED_COLOR, group: 'lakes', variant: 'fill' },
  { id: 'trout_stream', label: 'Trout stream', color: TROUT_STREAM_COLOR, group: 'trout', variant: 'line' },
  { id: 'wild_trout_stream', label: 'Wild trout stream', color: WILD_TROUT_COLOR, group: 'trout', variant: 'line' },
  { id: 'trout_reproduction', label: 'Wild trout reproduce', color: REPRODUCTION_COLOR, group: 'trout', variant: 'line' },
  { id: 'best_fishing', label: 'Best Fishing Waters', color: BEST_FISHING_COLOR, group: 'picks' },
  { id: 'wild_trout', label: 'Wild trout water', color: WILD_TROUT_COLOR, group: 'trout', variant: 'fill' },
  { id: 'special_regulation', label: 'Special regulations', color: SPECIAL_REG_COLOR, group: 'regulations', variant: 'line' },
  { id: 'restricted_stream', label: 'Restricted waters', color: RESTRICTED_COLOR, group: 'regulations', variant: 'line' },
  { id: 'pfr_access', label: 'Public fishing rights', color: PFR_ACCESS_COLOR, group: 'regulations', variant: 'fill' },
  { id: 'streambank_fishing', label: 'Streambank fishing', color: STREAMBANK_COLOR, group: 'regulations', variant: 'fill' },
  { id: 'stocked_water', label: 'Stocked (date in popup)', color: STOCKED_LAKE_COLOR, group: 'stocking' },
  { id: 'stocking_planned', label: 'Planned, not yet stocked', color: PLANNED_STOCKING_COLOR, group: 'stocking', variant: 'ring' },
  { id: 'stocked_stream', label: 'Stocked stream', color: STOCKED_LINE_COLOR, group: 'stocking', variant: 'line' },
  { id: 'stocked_lake', label: 'Stocked lake', color: STOCKED_LAKE_COLOR, group: 'stocking', variant: 'fill' },
  { id: 'kids_pond', label: 'Kids fishing pond', color: WATER_PIN_COLOR.Stocking, group: 'stocking' },
  { id: 'stocking', label: 'Stocking (flow data)', color: WATER_PIN_COLOR.Stocking, group: 'stocking' },
  { id: 'usgs_flow', label: 'Extra river flow (USGS)', color: USGS_EXTRA_FLOW_COLOR, group: 'conditions', variant: 'line' },
  {
    id: 'harbor_met',
    label: 'NY Harbor met (measured)',
    color: HARBOR_MET_COLOR,
    group: 'conditions',
  },
  {
    id: 'harbor_water_level',
    label: 'NY Harbor water level (measured vs predicted)',
    color: HARBOR_WATER_LEVEL_COLOR,
    group: 'conditions',
  },
  { id: 'coastal_access', label: 'Coastal / shore access', color: COASTAL_ACCESS_COLOR, group: 'saltwater' },
  { id: 'fish_consumption_advisory', label: 'Fish consumption advisory', color: ADVISORY_COLOR, group: 'saltwater' },
  { id: 'ocean_fishing_area', label: 'Ocean fishing area', color: OCEAN_AREA_COLOR, group: 'saltwater', variant: 'fill' },
  { id: 'artificial_reef', label: 'Artificial reef', color: REEF_COLOR, group: 'saltwater', variant: 'fill' },
  { id: 'tide_station', label: 'Tide station', color: TIDE_STATION_COLOR, group: 'saltwater' },
];

/** Legend entries by group, in display order; groups with no entries are left out. */
export function fishingLegendByGroup(
  entries: FishingLegendEntry[] = FISHING_LEGEND_ENTRIES,
): { id: FishingLegendGroup; label: string; entries: FishingLegendEntry[] }[] {
  return FISHING_LEGEND_GROUPS.map((group) => ({
    ...group,
    entries: entries.filter((entry) => entry.group === group.id),
  })).filter((group) => group.entries.length > 0);
}

const KINDS: { id: FreshwaterKind; radius: number }[] = [
  { id: 'Lake', radius: 7 },
  { id: 'River', radius: 5 },
  { id: 'Stocking', radius: 4 },
];

export const FISHING_PARKING_LAYER = 'bannquet-fishing-parking';
export const FISHING_PARKING_SOURCE = 'bannquet-fishing-parking-src';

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

export const FISHING_POINT_MIN_ZOOM = 8;
export const FISHING_LINE_MIN_ZOOM = 10;
export const FISHING_FILL_MIN_ZOOM = 9;

/** Heavy layers that only draw closer in. */
export const FISHING_KIND_MIN_ZOOM: Partial<Record<FishingGisKind, number>> = {
  trout_reproduction: 11,
  ocean_fishing_area: 9,
  artificial_reef: 9,
  tide_station: 8,
  harbor_met: 9,
  harbor_water_level: 9,
  usgs_flow: 10,
};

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
  ...KINDS.map((layer) => `bannquet-fishing-${layer.id.toLowerCase()}`),
  FISHING_PARKING_LAYER,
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
export const FISHING_GIS_CLUSTERS_LAYER = 'bannquet-fishing-gis-clusters';

export const FISHING_INTERACTIVE_LAYER_IDS = [
  ...FISHING_GIS_LINE_KINDS.map(gisLayerId),
  ...FISHING_GIS_FILL_KINDS.map(gisLayerId),
  FISHING_GIS_POINTS_LAYER,
  FISHING_GIS_CLUSTERS_LAYER,
  ...KINDS.map((k) => layerId(k.id)),
  FISHING_PARKING_LAYER,
];