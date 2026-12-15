import { MAP_GROUPS } from '@/lib/activities';
import { MAP_ZOOM } from '@/lib/maps/map-zoom';
import { PIN_KIND_LABELS, PIN_KINDS } from '@/lib/pin-kinds';
import type { MapLayerRegistryEntry } from '@/lib/maps/registry/types';

const Z = MAP_ZOOM.render;

const COMMUNITY_ROWS: MapLayerRegistryEntry[] = [
  {
    id: 'photos',
    label: 'Photos',
    group: 'Community',
    maps: { community: { defaultOn: true, more: false, legendOrder: 0 } },
    dataSource: { kind: 'community-objects' },
    pinStyle: { kind: 'community-photo-thumb' },
    popup: 'communityMapPopupModel',
    countSource: { kind: 'community-legend-objects' },
    minZoom: Z,
    community: { template: 'row' },
  },
  {
    id: 'routes',
    label: 'Routes',
    group: 'Community',
    maps: { community: { defaultOn: true, more: false, legendOrder: 1 } },
    dataSource: { kind: 'community-objects' },
    pinStyle: { kind: 'legend-swatch-only' },
    popup: 'communityMapPopupModel',
    countSource: { kind: 'community-legend-objects' },
    minZoom: Z,
    community: { template: 'row' },
  },
  {
    id: 'pins',
    label: 'Pins',
    group: 'Community',
    maps: { community: { defaultOn: true, more: false, legendOrder: 2 } },
    dataSource: { kind: 'community-objects' },
    pinStyle: { kind: 'shared-map-pin' },
    popup: 'communityMapPopupModel',
    countSource: { kind: 'community-legend-objects' },
    minZoom: Z,
    community: { template: 'row' },
  },
];

const ROUTE_GROUP_ENTRIES: MapLayerRegistryEntry[] = (Object.keys(MAP_GROUPS) as Array<keyof typeof MAP_GROUPS>).map(
  (group, index) => ({
    id: `route-group:${group}`,
    label: MAP_GROUPS[group].label,
    group: 'Community' as const,
    maps: { community: { defaultOn: true, more: false, legendOrder: 10 + index } },
    dataSource: { kind: 'community-objects' },
    pinStyle: { kind: 'legend-swatch-only' },
    popup: 'communityMapPopupModel',
    countSource: { kind: 'community-legend-objects' },
    minZoom: Z,
    community: { template: 'route-group' },
  }),
);

const PIN_KIND_ENTRIES: MapLayerRegistryEntry[] = PIN_KINDS.map((kind, index) => ({
  id: `pin:${PIN_KIND_LABELS[kind]}`,
  label: PIN_KIND_LABELS[kind],
  group: 'Community' as const,
  maps: { community: { defaultOn: true, more: false, legendOrder: 20 + index } },
  dataSource: { kind: 'community-objects' },
  pinStyle: { kind: 'shared-map-pin' },
  popup: 'communityMapPopupModel',
  countSource: { kind: 'community-legend-objects' },
  minZoom: Z,
  community: { template: 'pin-kind' },
}));

export const COMMUNITY_REGISTRY_ENTRIES: MapLayerRegistryEntry[] = [
  ...COMMUNITY_ROWS,
  ...ROUTE_GROUP_ENTRIES,
  ...PIN_KIND_ENTRIES,
];