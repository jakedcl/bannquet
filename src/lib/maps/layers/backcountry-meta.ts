import { MAP_ZOOM } from '@/lib/maps/map-zoom';
import { NEUTRAL_PIN_COLOR } from '@/lib/maps/map';
import type { BackcountryKind } from '@/lib/backcountry/types';

const TRAIL_COLOR = '#2d5a27';
const AT_TRAIL_COLOR = '#1f6b4a';
const SHELTER_COLOR = '#6b4a2e';
const HUT_COLOR = '#7a5838';
const CAMPSITE_COLOR = '#c45c26';
const FIRETOWER_COLOR = '#9a2d2d';
const TRAILHEAD_COLOR = '#3d3d5c';
const PARKING_COLOR = '#4a4a6a';
const VISTA_COLOR = '#1a6b8a';
const WATER_SOURCE_COLOR = '#2b6cb0';
const BOUNDARY_COLOR = '#5a3d2e';
export const PUBLIC_LAND_FILL = '#b8c9a8';

/** The legend's ids. One `trails` row covers both the hiking trail and the Appalachian Trail layers. */
export type BackcountryLegendEntryId =
  | Exclude<BackcountryKind, 'trail' | 'at_trail'>
  | 'trails'
  | 'public_land'
  | 'park_boundary'
  | 'other_member_pins';

export const BACKCOUNTRY_MORE_LEGEND_ENTRY_IDS = new Set<BackcountryLegendEntryId>([
  'hut',
  'firetower',
  'water_source',
  'park_boundary',
  'other_member_pins',
]);

export type BackcountryLegendEntry = {
  id: BackcountryLegendEntryId;
  label: string;
  color: string;
  variant?: 'line' | 'dot' | 'fill';
};

export const BACKCOUNTRY_LEGEND_ENTRIES: BackcountryLegendEntry[] = [
  { id: 'trails', label: 'Trails', color: TRAIL_COLOR, variant: 'line' },
  { id: 'public_land', label: 'Open public land', color: PUBLIC_LAND_FILL, variant: 'fill' },
  { id: 'shelter', label: 'Lean-to / shelter', color: SHELTER_COLOR, variant: 'dot' },
  { id: 'hut', label: 'Hut / lodge', color: HUT_COLOR, variant: 'dot' },
  { id: 'campsite', label: 'Primitive campsite', color: CAMPSITE_COLOR, variant: 'dot' },
  { id: 'firetower', label: 'Fire tower / lookout', color: FIRETOWER_COLOR, variant: 'dot' },
  { id: 'trailhead', label: 'Trailhead', color: TRAILHEAD_COLOR, variant: 'dot' },
  { id: 'parking', label: 'Parking', color: PARKING_COLOR, variant: 'dot' },
  { id: 'vista', label: 'Scenic vista', color: VISTA_COLOR, variant: 'dot' },
  { id: 'water_source', label: 'Water source', color: WATER_SOURCE_COLOR, variant: 'dot' },
  { id: 'park_boundary', label: 'Park boundaries', color: BOUNDARY_COLOR, variant: 'line' },
  { id: 'other_member_pins', label: 'Other member pins', color: NEUTRAL_PIN_COLOR, variant: 'dot' },
];

export const BACKCOUNTRY_KIND_PAINT: Record<BackcountryKind | 'park_boundary', { color: string; radius?: number }> = {
  trail: { color: TRAIL_COLOR },
  at_trail: { color: AT_TRAIL_COLOR },
  shelter: { color: SHELTER_COLOR, radius: 5 },
  hut: { color: HUT_COLOR, radius: 5.5 },
  campsite: { color: CAMPSITE_COLOR, radius: 4.5 },
  firetower: { color: FIRETOWER_COLOR, radius: 5.5 },
  trailhead: { color: TRAILHEAD_COLOR, radius: 4.5 },
  parking: { color: PARKING_COLOR, radius: 4 },
  vista: { color: VISTA_COLOR, radius: 4.5 },
  water_source: { color: WATER_SOURCE_COLOR, radius: 4.5 },
  park_boundary: { color: BOUNDARY_COLOR },
};

export const BACKCOUNTRY_TRAIL_LAYER = 'bannquet-backcountry-trail';
export const BACKCOUNTRY_AT_TRAIL_LAYER = 'bannquet-backcountry-at-trail';
export const BACKCOUNTRY_PUBLIC_LAND_LAYER = 'bannquet-backcountry-public-land';
export const BACKCOUNTRY_BOUNDARY_LAYER = 'bannquet-backcountry-park-boundary';
export const BACKCOUNTRY_TRAIL_SOURCE = 'bannquet-backcountry-trail-src';
export const BACKCOUNTRY_AT_TRAIL_SOURCE = 'bannquet-backcountry-at-trail-src';
export const BACKCOUNTRY_PUBLIC_LAND_SOURCE = 'bannquet-backcountry-public-land-src';
export const BACKCOUNTRY_BOUNDARY_SOURCE = 'bannquet-backcountry-park-src';

export const BACKCOUNTRY_POINT_KINDS = [
  'shelter',
  'hut',
  'campsite',
  'firetower',
  'trailhead',
  'parking',
  'vista',
  'water_source',
] as const satisfies BackcountryKind[];

export function pointLayerId(kind: (typeof BACKCOUNTRY_POINT_KINDS)[number]): string {
  return `bannquet-backcountry-${kind}`;
}

export function pointSourceId(kind: (typeof BACKCOUNTRY_POINT_KINDS)[number]): string {
  return `bannquet-backcountry-src-${kind}`;
}

export const BACKCOUNTRY_POINT_LAYER_IDS = new Set(BACKCOUNTRY_POINT_KINDS.map(pointLayerId));

export const BACKCOUNTRY_POINTS_LAYER = 'bannquet-backcountry-points';
export const BACKCOUNTRY_POINTS_HIT_LAYER = 'bannquet-backcountry-points-hit';
export const BACKCOUNTRY_COMMUNITY_POINTS_SOURCE = 'bannquet-backcountry-community-points-src';
export const BACKCOUNTRY_COMMUNITY_POINTS_LAYER = 'bannquet-backcountry-community-points';
export const BACKCOUNTRY_COMMUNITY_POINTS_HIT_LAYER = 'bannquet-backcountry-community-points-hit';
export const BACKCOUNTRY_COMMUNITY_OTHER_POINTS_SOURCE = 'bannquet-backcountry-community-other-src';
export const BACKCOUNTRY_COMMUNITY_OTHER_POINTS_LAYER = 'bannquet-backcountry-community-other';
export const BACKCOUNTRY_COMMUNITY_OTHER_POINTS_HIT_LAYER = 'bannquet-backcountry-community-other-hit';

export const BACKCOUNTRY_INTERACTIVE_LAYER_IDS = [
  BACKCOUNTRY_TRAIL_LAYER,
  BACKCOUNTRY_AT_TRAIL_LAYER,
  BACKCOUNTRY_BOUNDARY_LAYER,
  BACKCOUNTRY_POINTS_LAYER,
  BACKCOUNTRY_POINTS_HIT_LAYER,
  BACKCOUNTRY_COMMUNITY_POINTS_LAYER,
  BACKCOUNTRY_COMMUNITY_POINTS_HIT_LAYER,
  BACKCOUNTRY_COMMUNITY_OTHER_POINTS_LAYER,
  BACKCOUNTRY_COMMUNITY_OTHER_POINTS_HIT_LAYER,
];

export const BACKCOUNTRY_LAYER_IDS = new Set([
  BACKCOUNTRY_PUBLIC_LAND_LAYER,
  ...BACKCOUNTRY_INTERACTIVE_LAYER_IDS,
]);

export const BACKCOUNTRY_POINT_MIN_ZOOM = MAP_ZOOM.render;
export const BACKCOUNTRY_TRAIL_MIN_ZOOM = MAP_ZOOM.render;
export const BACKCOUNTRY_PUBLIC_LAND_MIN_ZOOM = MAP_ZOOM.render;

/** Shown in the UI when the map is below trail detail zoom. */
export const BACKCOUNTRY_ZOOM_HINT_TRAILS = MAP_ZOOM.linesLoadZoom;