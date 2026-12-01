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

export type FishingLegendEntry = {
  id: string;
  label: string;
  color: string;
  variant?: 'depth' | 'line' | 'fill';
};

export const FISHING_LEGEND_ENTRIES: FishingLegendEntry[] = [
  { id: 'river', label: 'River gauge', color: WATER_PIN_COLOR.River, variant: 'line' },
  { id: 'lake', label: 'Lake', color: WATER_PIN_COLOR.Lake },
  { id: 'stocking', label: 'Stocking (flow data)', color: WATER_PIN_COLOR.Stocking },
  { id: 'trout_stream', label: 'Trout stream (NY)', color: TROUT_STREAM_COLOR, variant: 'line' },
  { id: 'special_regulation', label: 'Special regulations', color: SPECIAL_REG_COLOR, variant: 'line' },
  { id: 'restricted_stream', label: 'Restricted waters', color: RESTRICTED_COLOR, variant: 'line' },
  { id: 'pfr_access', label: 'Public fishing rights (NY)', color: PFR_ACCESS_COLOR, variant: 'fill' },
  { id: 'streambank_fishing', label: 'Streambank fishing (VT)', color: STREAMBANK_COLOR, variant: 'fill' },
  { id: 'wild_trout', label: 'Wild trout water', color: WILD_TROUT_COLOR, variant: 'fill' },
  { id: 'stocked_stream', label: 'Stocked stream (NH)', color: STOCKED_LINE_COLOR, variant: 'line' },
  { id: 'stocked_lake', label: 'Stocked lake (NH)', color: STOCKED_LAKE_COLOR, variant: 'fill' },
  { id: 'fishing_access', label: 'Fishing / boat access', color: FISHING_ACCESS_COLOR },
  { id: 'fishing_pier', label: 'Fishing pier (NY)', color: FISHING_PIER_COLOR },
  { id: 'kids_pond', label: 'Kids fishing pond (NH)', color: WATER_PIN_COLOR.Stocking },
  { id: 'parking', label: 'Fishing parking', color: WATER_PIN_COLOR.parking },
  { id: 'depth', label: 'Lake & coastal depth', color: DEPTH_LEGEND_COLOR, variant: 'depth' },
];

const KINDS: { id: FreshwaterKind; radius: number }[] = [
  { id: 'Lake', radius: 7 },
  { id: 'River', radius: 5 },
  { id: 'Stocking', radius: 4 },
];

export const FISHING_PARKING_LAYER = 'bannquet-fishing-parking';
export const FISHING_PARKING_SOURCE = 'bannquet-fishing-parking-src';

export const FISHING_GIS_LINE_KINDS: FishingGisKind[] = [
  'trout_stream',
  'special_regulation',
  'restricted_stream',
  'stocked_stream',
];

export const FISHING_GIS_FILL_KINDS: FishingGisKind[] = [
  'pfr_access',
  'special_regulation_lake',
  'restricted_lake',
  'wild_trout',
  'streambank_fishing',
  'stocked_lake',
];

export const FISHING_GIS_POINT_KINDS: FishingGisKind[] = [
  'boat_launch',
  'fishing_pier',
  'fishing_access',
  'kids_pond',
];

export const FISHING_KIND_PAINT: Record<FishingGisKind | 'pfr_parking', { color: string; radius?: number }> = {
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
  dec_parking: { color: WATER_PIN_COLOR.parking, radius: 4 },
  pfr_parking: { color: WATER_PIN_COLOR.parking, radius: 4 },
};

export const FISHING_POINT_MIN_ZOOM = 8;
export const FISHING_LINE_MIN_ZOOM = 10;
export const FISHING_FILL_MIN_ZOOM = 9;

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

export const FISHING_INTERACTIVE_LAYER_IDS = [
  ...FISHING_GIS_LINE_KINDS.map(gisLayerId),
  ...FISHING_GIS_FILL_KINDS.map(gisLayerId),
  ...FISHING_GIS_POINT_KINDS.map(gisLayerId),
  ...KINDS.map((k) => layerId(k.id)),
  FISHING_PARKING_LAYER,
];