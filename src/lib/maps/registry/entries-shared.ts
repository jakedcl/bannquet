import { MAP_ZOOM } from '@/lib/maps/map-zoom';
import { WATER_PIN_COLOR } from '@/lib/fishing/water-places';
import type { MapLayerRegistryEntry } from '@/lib/maps/registry/types';

const Z = MAP_ZOOM.render;
const PARKING_SITE_COLOR = '#4a4a6a';
const BOAT_LAUNCH_COLOR = '#1a6b8a';

/** Cross-map legend rows merged in map-merge phase 4. */
export const SHARED_MAP_REGISTRY_ENTRIES: MapLayerRegistryEntry[] = [
  {
    id: 'parking',
    label: 'Parking',
    group: 'Land',
    maps: {
      backcountry: { defaultOn: true, more: false, legendOrder: 7 },
      fishing: { defaultOn: false, more: false, legendOrder: -1 },
    },
    // Backcountry map: backcountry PMTiles `parking`. Fishing map: fishing PMTiles `dec_parking` when tiles are on.
    dataSource: { kind: 'official-pmtiles', dataset: 'backcountry', pointKind: 'parking' },
    pinStyle: { kind: 'shared-map-pin' },
    popup: 'backcountryPopupModel',
    countSource: { kind: 'backcountry-legend-count', field: 'parking' },
    minZoom: Z,
    backcountry: {
      uiGroup: 'sites',
      variant: 'dot',
      color: PARKING_SITE_COLOR,
    },
    fishing: {
      role: 'catalog',
      rowId: 'access',
      catalogLabel: 'Fishing parking',
      color: WATER_PIN_COLOR.parking,
    },
  },
  {
    id: 'boat_launch',
    label: 'Boat launch & access',
    group: 'Water',
    maps: {
      fishing: { defaultOn: false, more: false, legendOrder: -1 },
    },
    dataSource: { kind: 'official-pmtiles', dataset: 'fishing', pointKind: 'boat_launch' },
    pinStyle: { kind: 'fishing-paint', paintKey: 'boat_launch' },
    popup: 'fishingGisPopupModel',
    countSource: { kind: 'none' },
    minZoom: Z,
    fishing: {
      role: 'catalog',
      rowId: 'access',
      color: BOAT_LAUNCH_COLOR,
    },
  },
];