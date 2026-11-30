import type { FreshwaterKind } from '@/lib/fishing/map-places';
import { WATER_PIN_COLOR } from '@/lib/fishing/water-places';

const DEPTH_LEGEND_COLOR = '#1a6b8a';

export type FishingLegendEntry = {
  id: string;
  label: string;
  color: string;
  variant?: 'depth';
};

export const FISHING_LEGEND_ENTRIES: FishingLegendEntry[] = [
  { id: 'river', label: 'River gauge', color: WATER_PIN_COLOR.River },
  { id: 'lake', label: 'Lake', color: WATER_PIN_COLOR.Lake },
  { id: 'stocking', label: 'Stocking', color: WATER_PIN_COLOR.Stocking },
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

export const FISHING_PLACE_LAYER_IDS = new Set([
  ...KINDS.map((layer) => `bannquet-fishing-${layer.id.toLowerCase()}`),
  FISHING_PARKING_LAYER,
]);

export { KINDS };

export function sourceId(kind: FreshwaterKind): string {
  return `bannquet-fishing-src-${kind.toLowerCase()}`;
}

export function layerId(kind: FreshwaterKind): string {
  return `bannquet-fishing-${kind.toLowerCase()}`;
}

export const FISHING_INTERACTIVE_LAYER_IDS = [...FISHING_PLACE_LAYER_IDS];