import type { MapTypeId } from '@/lib/maps/map-types';

/** Cross-map legend family used by the future unified legend (phase 3). */
export const MAP_LAYER_GROUPS = ['Mountains', 'Land', 'Water', 'Fish', 'Weather', 'Community'] as const;
export type MapLayerGroup = (typeof MAP_LAYER_GROUPS)[number];

export type MapLayerMapPresence = {
  /** Whether this row starts checked when nothing is saved. */
  defaultOn: boolean;
  /** Listed under the legend's collapsed More section. */
  more: boolean;
  /** Sort key within this map's legend (ascending). */
  legendOrder: number;
};

export type DataSourceRef =
  | { kind: 'backcountry-official' }
  | { kind: 'backcountry-community' }
  | { kind: 'official-pmtiles'; dataset: 'backcountry' | 'fishing'; pointKind?: string }
  | { kind: 'static-geojson'; file: 'peaks' | 'water-stations' }
  | { kind: 'fishing-gis'; entryId: string }
  | { kind: 'fishing-place'; placeKind: 'River' | 'Lake' | 'Stocking' }
  | { kind: 'fishing-depth' }
  | { kind: 'fishing-parking' }
  | { kind: 'fishing-community-put-in' }
  | { kind: 'weather-objects' }
  | { kind: 'weather-raster' }
  | { kind: 'weather-lazy' }
  | { kind: 'community-objects' };

export type PinStyleRef =
  | { kind: 'shared-map-pin' }
  | { kind: 'backcountry-paint'; paintKey: string }
  | { kind: 'fishing-paint'; paintKey: string }
  | { kind: 'weather-paint'; paintKey: string }
  | { kind: 'legend-swatch-only' }
  | { kind: 'community-photo-thumb' };

export type PopupBuilderRef =
  | 'backcountryPopupModel'
  | 'fishingGisPopupModel'
  | 'weatherPopupModel'
  | 'weatherAlertPopupModel'
  | 'communityMapPopupModel';

export type CountSourceRef =
  | { kind: 'backcountry-legend-count'; field: string }
  | { kind: 'fishing-legend-row'; rowId: string }
  | { kind: 'weather-legend-objects' }
  | { kind: 'community-legend-objects' }
  | { kind: 'none' };

export type BackcountryRegistryMeta = {
  uiGroup?: 'trails' | 'land' | 'sites';
  /** Not under trails/land/sites headings (park boundaries, other member pins). */
  standalone?: boolean;
  variant: 'line' | 'dot' | 'fill';
  color: string;
  dashed?: boolean;
};

export type FishingRegistryMeta =
  | {
      role: 'row';
      swatchEntryId: string;
    }
  | {
      role: 'catalog';
      rowId: string;
      /** Legend / paint catalog label when it differs from the cross-map `label`. */
      catalogLabel?: string;
      variant?: 'depth' | 'line' | 'fill' | 'ring';
      color: string;
    };

export type WeatherRegistryMeta = {
  control: 'point' | 'stationType' | 'area' | 'background';
  gradient?: readonly string[];
  lazy?: boolean;
};

export type CommunityRegistryMeta = {
  /** Fixed row id or prefix (`route-group:`, `pin:`) for dynamic rows. */
  template: 'row' | 'route-group' | 'pin-kind';
};

export type MapLayerRegistryEntry = {
  id: string;
  label: string;
  group: MapLayerGroup;
  maps: Partial<Record<MapTypeId, MapLayerMapPresence>>;
  dataSource: DataSourceRef;
  pinStyle: PinStyleRef;
  popup: PopupBuilderRef;
  countSource: CountSourceRef;
  /** Pins must not vanish by zoom; omit when not a point layer. */
  minZoom?: number;
  maxZoom?: number;
  /** Cross-map merge note during registry rollout (remove when merge ships). */
  p4DedupeNote?: string;
  backcountry?: BackcountryRegistryMeta;
  fishing?: FishingRegistryMeta;
  weather?: WeatherRegistryMeta;
  community?: CommunityRegistryMeta;
};