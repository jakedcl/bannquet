import { WATER_PIN_COLOR } from '@/lib/fishing/water-places';
import { MAP_ZOOM } from '@/lib/maps/map-zoom';
import type { MapLayerRegistryEntry } from '@/lib/maps/registry/types';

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
const LAKE_COLD_COLOR = '#3d6b4a';
const LAKE_WARM_COLOR = '#6a7a4a';
const LAKE_MIXED_COLOR = '#4a7a5a';

const Z = MAP_ZOOM.render;
const MORE_ROWS = new Set(['trout', 'stocked', 'rules', 'ocean', 'picks']);

type FishingRowId =
  | 'conditions'
  | 'access'
  | 'trout'
  | 'stocked'
  | 'rules'
  | 'lakes'
  | 'ocean'
  | 'picks';

const FISHING_ROWS: {
  id: FishingRowId;
  label: string;
  swatchEntryId: string;
  defaultOn: boolean;
  order: number;
}[] = [
  { id: 'conditions', label: 'Conditions now', swatchEntryId: 'river', defaultOn: true, order: 0 },
  { id: 'access', label: 'Get on the water', swatchEntryId: 'fishing_access', defaultOn: true, order: 1 },
  { id: 'trout', label: 'Trout water', swatchEntryId: 'trout_stream', defaultOn: false, order: 2 },
  { id: 'stocked', label: 'Stocked', swatchEntryId: 'stocked_water', defaultOn: false, order: 3 },
  { id: 'rules', label: 'Rules', swatchEntryId: 'special_regulation', defaultOn: false, order: 4 },
  { id: 'lakes', label: 'Lakes', swatchEntryId: 'lake_mixed', defaultOn: true, order: 5 },
  { id: 'ocean', label: 'Ocean', swatchEntryId: 'ocean_fishing_area', defaultOn: false, order: 6 },
  { id: 'picks', label: 'State picks', swatchEntryId: 'best_fishing', defaultOn: false, order: 7 },
];

const FISHING_CATALOG: {
  id: string;
  label: string;
  color: string;
  row: FishingRowId;
  variant?: 'depth' | 'line' | 'fill' | 'ring';
  data:
    | { kind: 'fishing-gis'; entryId: string }
    | { kind: 'fishing-place'; placeKind: 'River' | 'Lake' | 'Stocking' }
    | { kind: 'fishing-depth' }
    | { kind: 'fishing-parking' }
    | { kind: 'fishing-community-put-in' };
  p4?: string;
}[] = [
  { id: 'river', label: 'River gauge', color: WATER_PIN_COLOR.River, row: 'conditions', variant: 'line', data: { kind: 'fishing-place', placeKind: 'River' } },
  { id: 'lake', label: 'Lake', color: WATER_PIN_COLOR.Lake, row: 'lakes', data: { kind: 'fishing-place', placeKind: 'Lake' } },
  { id: 'depth', label: 'Lake & coastal depth', color: DEPTH_LEGEND_COLOR, row: 'conditions', variant: 'depth', data: { kind: 'fishing-depth' } },
  { id: 'fishing_access', label: 'Fishing / boat access', color: FISHING_ACCESS_COLOR, row: 'access', data: { kind: 'fishing-gis', entryId: 'fishing_access' } },
  { id: 'boat_launch', label: 'Boat launch', color: BOAT_LAUNCH_COLOR, row: 'access', data: { kind: 'fishing-gis', entryId: 'boat_launch' } },
  { id: 'fishing_pier', label: 'Fishing pier', color: FISHING_PIER_COLOR, row: 'access', data: { kind: 'fishing-gis', entryId: 'fishing_pier' } },
  {
    id: 'parking',
    label: 'Fishing parking',
    color: WATER_PIN_COLOR.parking,
    row: 'access',
    data: { kind: 'fishing-parking' },
    p4: 'Same saved id on both maps; DEC/board fishing parking vs backcountry trailhead parking until phase 4.',
  },
  { id: 'community_put_in', label: 'Crew put-in', color: BOAT_LAUNCH_COLOR, row: 'access', data: { kind: 'fishing-community-put-in' } },
  { id: 'family_fishing', label: 'Family-friendly fishing', color: FAMILY_FISHING_COLOR, row: 'access', data: { kind: 'fishing-gis', entryId: 'family_fishing' } },
  { id: 'fishing_facility', label: 'Fish & wildlife facility', color: FACILITY_COLOR, row: 'access', data: { kind: 'fishing-gis', entryId: 'fishing_facility' } },
  { id: 'lake_cold', label: 'Coldwater lake', color: LAKE_COLD_COLOR, row: 'lakes', variant: 'fill', data: { kind: 'fishing-gis', entryId: 'lake_cold' } },
  { id: 'lake_warm', label: 'Warmwater lake', color: LAKE_WARM_COLOR, row: 'lakes', variant: 'fill', data: { kind: 'fishing-gis', entryId: 'lake_warm' } },
  { id: 'lake_mixed', label: 'Cold and warm lake', color: LAKE_MIXED_COLOR, row: 'lakes', variant: 'fill', data: { kind: 'fishing-gis', entryId: 'lake_mixed' } },
  { id: 'trout_stream', label: 'Trout stream', color: TROUT_STREAM_COLOR, row: 'trout', variant: 'line', data: { kind: 'fishing-gis', entryId: 'trout_stream' } },
  { id: 'wild_trout_stream', label: 'Wild trout stream', color: WILD_TROUT_COLOR, row: 'trout', variant: 'line', data: { kind: 'fishing-gis', entryId: 'wild_trout_stream' } },
  { id: 'trout_reproduction', label: 'Wild trout reproduce', color: REPRODUCTION_COLOR, row: 'trout', variant: 'line', data: { kind: 'fishing-gis', entryId: 'trout_reproduction' } },
  { id: 'best_fishing', label: 'Best Fishing Waters', color: BEST_FISHING_COLOR, row: 'picks', data: { kind: 'fishing-gis', entryId: 'best_fishing' } },
  { id: 'wild_trout', label: 'Wild trout water', color: WILD_TROUT_COLOR, row: 'trout', variant: 'fill', data: { kind: 'fishing-gis', entryId: 'wild_trout' } },
  { id: 'special_regulation', label: 'Special regulations', color: SPECIAL_REG_COLOR, row: 'rules', variant: 'line', data: { kind: 'fishing-gis', entryId: 'special_regulation' } },
  { id: 'restricted_stream', label: 'Restricted waters', color: RESTRICTED_COLOR, row: 'rules', variant: 'line', data: { kind: 'fishing-gis', entryId: 'restricted_stream' } },
  { id: 'pfr_access', label: 'Public fishing rights', color: PFR_ACCESS_COLOR, row: 'rules', variant: 'fill', data: { kind: 'fishing-gis', entryId: 'pfr_access' } },
  { id: 'streambank_fishing', label: 'Streambank fishing', color: STREAMBANK_COLOR, row: 'rules', variant: 'fill', data: { kind: 'fishing-gis', entryId: 'streambank_fishing' } },
  { id: 'stocked_water', label: 'Stocked (date in popup)', color: STOCKED_LAKE_COLOR, row: 'stocked', data: { kind: 'fishing-gis', entryId: 'stocked_water' } },
  { id: 'stocking_planned', label: 'Planned, not yet stocked', color: PLANNED_STOCKING_COLOR, row: 'stocked', variant: 'ring', data: { kind: 'fishing-gis', entryId: 'stocking_planned' } },
  { id: 'stocked_stream', label: 'Stocked stream', color: STOCKED_LINE_COLOR, row: 'stocked', variant: 'line', data: { kind: 'fishing-gis', entryId: 'stocked_stream' } },
  { id: 'stocked_lake', label: 'Stocked lake', color: STOCKED_LAKE_COLOR, row: 'stocked', variant: 'fill', data: { kind: 'fishing-gis', entryId: 'stocked_lake' } },
  { id: 'kids_pond', label: 'Kids fishing pond', color: WATER_PIN_COLOR.Stocking, row: 'stocked', data: { kind: 'fishing-gis', entryId: 'kids_pond' } },
  { id: 'stocking', label: 'Stocking report', color: WATER_PIN_COLOR.Stocking, row: 'stocked', data: { kind: 'fishing-place', placeKind: 'Stocking' } },
  { id: 'usgs_flow', label: 'More river gauges', color: USGS_EXTRA_FLOW_COLOR, row: 'conditions', variant: 'line', data: { kind: 'fishing-gis', entryId: 'usgs_flow' } },
  { id: 'harbor_met', label: 'Harbor weather (Measured)', color: HARBOR_MET_COLOR, row: 'conditions', data: { kind: 'fishing-gis', entryId: 'harbor_met' } },
  {
    id: 'harbor_water_level',
    label: 'Harbor water level (Measured, Predicted)',
    color: HARBOR_WATER_LEVEL_COLOR,
    row: 'conditions',
    data: { kind: 'fishing-gis', entryId: 'harbor_water_level' },
  },
  { id: 'coastal_access', label: 'Coastal / shore access', color: COASTAL_ACCESS_COLOR, row: 'access', data: { kind: 'fishing-gis', entryId: 'coastal_access' } },
  { id: 'fish_consumption_advisory', label: 'Fish consumption advisory', color: ADVISORY_COLOR, row: 'rules', data: { kind: 'fishing-gis', entryId: 'fish_consumption_advisory' } },
  { id: 'ocean_fishing_area', label: 'Ocean fishing area', color: OCEAN_AREA_COLOR, row: 'ocean', variant: 'fill', data: { kind: 'fishing-gis', entryId: 'ocean_fishing_area' } },
  { id: 'artificial_reef', label: 'Artificial reef', color: REEF_COLOR, row: 'ocean', variant: 'fill', data: { kind: 'fishing-gis', entryId: 'artificial_reef' } },
  { id: 'tide_station', label: 'Tide station', color: TIDE_STATION_COLOR, row: 'ocean', data: { kind: 'fishing-gis', entryId: 'tide_station' } },
];

export const FISHING_REGISTRY_ROWS: MapLayerRegistryEntry[] = FISHING_ROWS.map((row) => ({
  id: row.id,
  label: row.label,
  group: 'Fish',
  maps: {
    fishing: {
      defaultOn: row.defaultOn,
      more: MORE_ROWS.has(row.id),
      legendOrder: row.order,
    },
  },
  dataSource: { kind: 'fishing-gis', entryId: row.id },
  pinStyle: { kind: 'legend-swatch-only' },
  popup: 'fishingGisPopupModel',
  countSource: { kind: 'fishing-legend-row', rowId: row.id },
  minZoom: Z,
  fishing: { role: 'row', swatchEntryId: row.swatchEntryId },
}));

const PARKING_SITE_COLOR = '#4a4a6a';

export const FISHING_REGISTRY_CATALOG: MapLayerRegistryEntry[] = FISHING_CATALOG.map((entry) => {
  const base: MapLayerRegistryEntry = {
    id: entry.id,
    label: entry.label,
    group: 'Fish',
    maps: {
      fishing: {
        defaultOn: false,
        more: false,
        legendOrder: -1,
      },
    },
    dataSource: entry.data,
    pinStyle: { kind: 'fishing-paint', paintKey: entry.id },
    popup: 'fishingGisPopupModel',
    countSource: { kind: 'none' },
    minZoom: Z,
    p4DedupeNote: entry.p4,
    fishing: {
      role: 'catalog',
      rowId: entry.row,
      catalogLabel: entry.id === 'parking' ? entry.label : undefined,
      variant: entry.variant,
      color: entry.color,
    },
  };
  if (entry.id !== 'parking') return base;
  return {
    ...base,
    group: 'Land',
    label: 'Parking',
    maps: {
      fishing: base.maps.fishing!,
      backcountry: { defaultOn: true, more: false, legendOrder: 7 },
    },
    dataSource: { kind: 'backcountry-official' },
    pinStyle: { kind: 'shared-map-pin' },
    popup: 'backcountryPopupModel',
    countSource: { kind: 'backcountry-legend-count', field: 'parking' },
    backcountry: {
      uiGroup: 'sites',
      variant: 'dot',
      color: PARKING_SITE_COLOR,
    },
  };
});

export const FISHING_REGISTRY_ENTRIES: MapLayerRegistryEntry[] = [
  ...FISHING_REGISTRY_ROWS,
  ...FISHING_REGISTRY_CATALOG,
];