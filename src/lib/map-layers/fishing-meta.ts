import type { FreshwaterKind } from '@/lib/fishing/map-places';
import type { NyDecFishingKind } from '@/lib/fishing/ny-dec-types';
import { WATER_PIN_COLOR } from '@/lib/fishing/water-places';

const DEPTH_LEGEND_COLOR = '#1a6b8a';

const TROUT_STREAM_COLOR = '#2d6a4f';
const SPECIAL_REG_COLOR = '#9a2d2d';
const PFR_ACCESS_COLOR = '#7a9e6a';
const BOAT_LAUNCH_COLOR = '#1a6b8a';
const FISHING_PIER_COLOR = '#4a4a6a';

export type FishingLegendEntry = {
  id: string;
  label: string;
  color: string;
  variant?: 'depth' | 'line' | 'fill';
};

export const FISHING_LEGEND_ENTRIES: FishingLegendEntry[] = [
  { id: 'river', label: 'River gauge', color: WATER_PIN_COLOR.River, variant: 'line' },
  { id: 'lake', label: 'Lake', color: WATER_PIN_COLOR.Lake },
  { id: 'stocking', label: 'Stocking', color: WATER_PIN_COLOR.Stocking },
  { id: 'trout_stream', label: 'Trout stream', color: TROUT_STREAM_COLOR, variant: 'line' },
  { id: 'special_regulation', label: 'Special regulations', color: SPECIAL_REG_COLOR, variant: 'line' },
  { id: 'pfr_access', label: 'Public fishing rights', color: PFR_ACCESS_COLOR, variant: 'fill' },
  { id: 'boat_launch', label: 'Boat launch', color: BOAT_LAUNCH_COLOR },
  { id: 'fishing_pier', label: 'Fishing pier / platform', color: FISHING_PIER_COLOR },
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

export const FISHING_TROUT_STREAM_LAYER = 'bannquet-fishing-trout-stream';
export const FISHING_TROUT_STREAM_SOURCE = 'bannquet-fishing-trout-stream-src';
export const FISHING_SPECIAL_REG_LAYER = 'bannquet-fishing-special-reg';
export const FISHING_SPECIAL_REG_SOURCE = 'bannquet-fishing-special-reg-src';
export const FISHING_PFR_ACCESS_LAYER = 'bannquet-fishing-pfr-access';
export const FISHING_PFR_ACCESS_SOURCE = 'bannquet-fishing-pfr-access-src';
export const FISHING_BOAT_LAUNCH_LAYER = 'bannquet-fishing-boat-launch';
export const FISHING_BOAT_LAUNCH_SOURCE = 'bannquet-fishing-boat-launch-src';
export const FISHING_PIER_LAYER = 'bannquet-fishing-pier';
export const FISHING_PIER_SOURCE = 'bannquet-fishing-pier-src';

export const FISHING_DEC_POINT_KINDS = ['boat_launch', 'fishing_pier'] as const satisfies readonly NyDecFishingKind[];

export const FISHING_DEC_LINE_LAYERS = [
  FISHING_TROUT_STREAM_LAYER,
  FISHING_SPECIAL_REG_LAYER,
] as const;

export const FISHING_DEC_LAYER_IDS = new Set([
  FISHING_TROUT_STREAM_LAYER,
  FISHING_SPECIAL_REG_LAYER,
  FISHING_PFR_ACCESS_LAYER,
  FISHING_BOAT_LAUNCH_LAYER,
  FISHING_PIER_LAYER,
]);

export const FISHING_POINT_MIN_ZOOM = 8;
export const FISHING_LINE_MIN_ZOOM = 10;
export const FISHING_PFR_MIN_ZOOM = 9;

export const FISHING_KIND_PAINT: Record<
  NyDecFishingKind | 'pfr_parking',
  { color: string; radius?: number }
> = {
  trout_stream: { color: TROUT_STREAM_COLOR },
  special_regulation: { color: SPECIAL_REG_COLOR },
  pfr_access: { color: PFR_ACCESS_COLOR },
  boat_launch: { color: BOAT_LAUNCH_COLOR, radius: 5 },
  fishing_pier: { color: FISHING_PIER_COLOR, radius: 4.5 },
  dec_parking: { color: WATER_PIN_COLOR.parking, radius: 4 },
  pfr_parking: { color: WATER_PIN_COLOR.parking, radius: 4 },
};

export function decPointLayerId(kind: (typeof FISHING_DEC_POINT_KINDS)[number]): string {
  return `bannquet-fishing-${kind.replaceAll('_', '-')}`;
}

export function decPointSourceId(kind: (typeof FISHING_DEC_POINT_KINDS)[number]): string {
  return `bannquet-fishing-src-${kind.replaceAll('_', '-')}`;
}

export const FISHING_PLACE_LAYER_IDS = new Set([
  ...KINDS.map((layer) => `bannquet-fishing-${layer.id.toLowerCase()}`),
  FISHING_PARKING_LAYER,
  ...FISHING_DEC_LAYER_IDS,
]);

export { KINDS };

export function sourceId(kind: FreshwaterKind): string {
  return `bannquet-fishing-src-${kind.toLowerCase()}`;
}

export function layerId(kind: FreshwaterKind): string {
  return `bannquet-fishing-${kind.toLowerCase()}`;
}

export const FISHING_INTERACTIVE_LAYER_IDS = [
  ...FISHING_DEC_LINE_LAYERS,
  FISHING_PFR_ACCESS_LAYER,
  ...FISHING_DEC_POINT_KINDS.map(decPointLayerId),
  ...KINDS.map((k) => layerId(k.id)),
  FISHING_PARKING_LAYER,
];