import type { BackcountryKind } from '@/lib/backcountry/types';

const TRAIL_COLOR = '#2d5a27';
const SHELTER_COLOR = '#6b4a2e';
const CAMPSITE_COLOR = '#c45c26';
const FIRETOWER_COLOR = '#9a2d2d';
const PARKING_COLOR = '#4a4a6a';
const VISTA_COLOR = '#1a6b8a';
const BOUNDARY_COLOR = '#5a3d2e';

export type BackcountryLegendEntry = {
  id: BackcountryKind;
  label: string;
  color: string;
  variant?: 'line' | 'dot';
};

export const BACKCOUNTRY_LEGEND_ENTRIES: BackcountryLegendEntry[] = [
  { id: 'trail', label: 'Hiking trail', color: TRAIL_COLOR, variant: 'line' },
  { id: 'shelter', label: 'Lean-to', color: SHELTER_COLOR, variant: 'dot' },
  { id: 'campsite', label: 'Primitive campsite', color: CAMPSITE_COLOR, variant: 'dot' },
  { id: 'firetower', label: 'Fire tower', color: FIRETOWER_COLOR, variant: 'dot' },
  { id: 'parking', label: 'Trailhead parking', color: PARKING_COLOR, variant: 'dot' },
  { id: 'vista', label: 'Scenic vista', color: VISTA_COLOR, variant: 'dot' },
];

export const BACKCOUNTRY_KIND_PAINT: Record<BackcountryKind | 'park_boundary', { color: string; radius?: number }> = {
  trail: { color: TRAIL_COLOR },
  shelter: { color: SHELTER_COLOR, radius: 5 },
  campsite: { color: CAMPSITE_COLOR, radius: 4.5 },
  firetower: { color: FIRETOWER_COLOR, radius: 5.5 },
  parking: { color: PARKING_COLOR, radius: 4 },
  vista: { color: VISTA_COLOR, radius: 4.5 },
  park_boundary: { color: BOUNDARY_COLOR },
};

export const BACKCOUNTRY_TRAIL_LAYER = 'bannquet-backcountry-trail';
export const BACKCOUNTRY_BOUNDARY_LAYER = 'bannquet-backcountry-park-boundary';
export const BACKCOUNTRY_TRAIL_SOURCE = 'bannquet-backcountry-trail-src';
export const BACKCOUNTRY_BOUNDARY_SOURCE = 'bannquet-backcountry-park-src';

export const BACKCOUNTRY_POINT_KINDS: BackcountryKind[] = [
  'shelter',
  'campsite',
  'firetower',
  'parking',
  'vista',
];

export function pointLayerId(kind: BackcountryKind): string {
  return `bannquet-backcountry-${kind}`;
}

export function pointSourceId(kind: BackcountryKind): string {
  return `bannquet-backcountry-src-${kind}`;
}

export const BACKCOUNTRY_POINT_LAYER_IDS = new Set(BACKCOUNTRY_POINT_KINDS.map(pointLayerId));

export const BACKCOUNTRY_INTERACTIVE_LAYER_IDS = [
  BACKCOUNTRY_TRAIL_LAYER,
  BACKCOUNTRY_BOUNDARY_LAYER,
  ...BACKCOUNTRY_POINT_KINDS.map(pointLayerId),
];

export const BACKCOUNTRY_LAYER_IDS = new Set([
  ...BACKCOUNTRY_INTERACTIVE_LAYER_IDS,
]);

export const BACKCOUNTRY_POINT_MIN_ZOOM = 8;
export const BACKCOUNTRY_TRAIL_MIN_ZOOM = 10;