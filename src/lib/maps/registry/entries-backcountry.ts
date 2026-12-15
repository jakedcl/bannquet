import { NEUTRAL_PIN_COLOR } from '@/lib/maps/map';
import { MAP_ZOOM } from '@/lib/maps/map-zoom';
import type { MapLayerRegistryEntry } from '@/lib/maps/registry/types';

const TRAIL_COLOR = '#2d5a27';
const SHELTER_COLOR = '#6b4a2e';
const HUT_COLOR = '#7a5838';
const CAMPSITE_COLOR = '#c45c26';
const FIRETOWER_COLOR = '#9a2d2d';
const TRAILHEAD_COLOR = '#3d3d5c';
const VISTA_COLOR = '#1a6b8a';
const WATER_SOURCE_COLOR = '#2b6cb0';
const BOUNDARY_COLOR = '#5a3d2e';
const PUBLIC_LAND_FILL = '#b8c9a8';

const Z = MAP_ZOOM.render;

function bc(
  id: string,
  label: string,
  order: number,
  opts: {
    defaultOn: boolean;
    more: boolean;
    uiGroup?: 'trails' | 'land' | 'sites';
    standalone?: boolean;
    variant: 'line' | 'dot' | 'fill';
    color: string;
    dashed?: boolean;
    countField: string;
    paintKey: string;
    p4?: string;
  },
): MapLayerRegistryEntry {
  return {
    id,
    label,
    group: 'Land',
    maps: {
      backcountry: { defaultOn: opts.defaultOn, more: opts.more, legendOrder: order },
    },
    dataSource: id === 'other_member_pins' ? { kind: 'backcountry-community' } : { kind: 'backcountry-official' },
    pinStyle:
      opts.variant === 'dot'
        ? { kind: 'shared-map-pin' }
        : { kind: 'backcountry-paint', paintKey: opts.paintKey },
    popup: 'backcountryPopupModel',
    countSource: { kind: 'backcountry-legend-count', field: opts.countField },
    minZoom: Z,
    p4DedupeNote: opts.p4,
    backcountry: {
      uiGroup: opts.uiGroup,
      standalone: opts.standalone,
      variant: opts.variant,
      color: opts.color,
      dashed: opts.dashed,
    },
  };
}

/** Backcountry legend rows (stable ids for saved toggles). */
export const BACKCOUNTRY_REGISTRY_ENTRIES: MapLayerRegistryEntry[] = [
  bc('trails', 'Trails', 0, {
    defaultOn: false,
    more: false,
    uiGroup: 'trails',
    variant: 'line',
    color: TRAIL_COLOR,
    dashed: true,
    countField: 'trails',
    paintKey: 'trail',
  }),
  bc('public_land', 'Open public land', 1, {
    defaultOn: true,
    more: false,
    uiGroup: 'land',
    variant: 'fill',
    color: PUBLIC_LAND_FILL,
    countField: 'public_land',
    paintKey: 'public_land',
  }),
  bc('shelter', 'Lean-to / shelter', 2, {
    defaultOn: true,
    more: false,
    uiGroup: 'sites',
    variant: 'dot',
    color: SHELTER_COLOR,
    countField: 'shelter',
    paintKey: 'shelter',
  }),
  bc('hut', 'Hut / lodge', 3, {
    defaultOn: true,
    more: true,
    uiGroup: 'sites',
    variant: 'dot',
    color: HUT_COLOR,
    countField: 'hut',
    paintKey: 'hut',
  }),
  bc('campsite', 'Primitive campsite', 4, {
    defaultOn: true,
    more: false,
    uiGroup: 'sites',
    variant: 'dot',
    color: CAMPSITE_COLOR,
    countField: 'campsite',
    paintKey: 'campsite',
  }),
  bc('firetower', 'Fire tower / lookout', 5, {
    defaultOn: true,
    more: true,
    uiGroup: 'sites',
    variant: 'dot',
    color: FIRETOWER_COLOR,
    countField: 'firetower',
    paintKey: 'firetower',
  }),
  bc('trailhead', 'Trailhead', 6, {
    defaultOn: true,
    more: false,
    uiGroup: 'sites',
    variant: 'dot',
    color: TRAILHEAD_COLOR,
    countField: 'trailhead',
    paintKey: 'trailhead',
  }),
  bc('vista', 'Scenic vista', 8, {
    defaultOn: true,
    more: false,
    uiGroup: 'sites',
    variant: 'dot',
    color: VISTA_COLOR,
    countField: 'vista',
    paintKey: 'vista',
  }),
  bc('water_source', 'Water source', 9, {
    defaultOn: true,
    more: true,
    uiGroup: 'sites',
    variant: 'dot',
    color: WATER_SOURCE_COLOR,
    countField: 'water_source',
    paintKey: 'water_source',
  }),
  bc('park_boundary', 'Park boundaries', 10, {
    defaultOn: true,
    more: true,
    standalone: true,
    variant: 'line',
    color: BOUNDARY_COLOR,
    dashed: false,
    countField: 'park_boundary',
    paintKey: 'park_boundary',
  }),
  bc('other_member_pins', 'Other member pins', 11, {
    defaultOn: false,
    more: true,
    standalone: true,
    variant: 'dot',
    color: NEUTRAL_PIN_COLOR,
    countField: 'other_member_pins',
    paintKey: 'other_member_pins',
  }),
];