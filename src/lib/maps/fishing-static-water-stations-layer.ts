import {
  mapPinCircleLayout,
  mapPinCirclePaint,
  mapPinHitCirclePaint,
  MAP_PIN_HALO_COLOR,
} from '@/lib/maps/map-pin-style';
import type { FilterSpecification, GeoJSONSource, Map as MlMap } from 'maplibre-gl';
import type { FishingGisKind } from '@/lib/fishing/fishing-gis-types';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import {
  FISHING_KIND_PAINT,
  FISHING_POINT_MIN_ZOOM,
} from '@/lib/maps/layers/fishing-meta';
import type { FishingLegendRowId } from '@/lib/maps/layers/fishing-meta';
import { isFishingEntryEnabled } from '@/lib/maps/layers/fishing-legend-controls';
import {
  fishingStaticWaterStationFeatures,
  FISHING_STATIC_STATION_GIS_KINDS,
} from '@/lib/maps/fishing-static-water-stations';

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

export const FISHING_STATIC_STATIONS_SOURCE = 'bannquet-fishing-static-stations-src';

export const FISHING_STATIC_TIDE_LAYER = 'bannquet-fishing-static-tide';
export const FISHING_STATIC_TIDE_HIT_LAYER = 'bannquet-fishing-static-tide-hit';
export const FISHING_STATIC_HARBOR_MET_LAYER = 'bannquet-fishing-static-harbor-met';
export const FISHING_STATIC_HARBOR_MET_HIT_LAYER = 'bannquet-fishing-static-harbor-met-hit';
export const FISHING_STATIC_HARBOR_WL_LAYER = 'bannquet-fishing-static-harbor-wl';
export const FISHING_STATIC_HARBOR_WL_HIT_LAYER = 'bannquet-fishing-static-harbor-wl-hit';

/** Back-compat alias used in tests that expect one static layer id. */
export const FISHING_STATIC_STATIONS_LAYER = FISHING_STATIC_TIDE_LAYER;

type StaticStationKind = 'tide_station' | 'harbor_met' | 'harbor_water_level';

const ROW_BY_KIND: Record<StaticStationKind, FishingLegendRowId> = {
  tide_station: 'ocean',
  harbor_met: 'conditions',
  harbor_water_level: 'conditions',
};

const CATALOG_ENTRY_BY_KIND: Record<StaticStationKind, string> = {
  tide_station: 'tide_station',
  harbor_met: 'harbor_met',
  harbor_water_level: 'harbor_water_level',
};

export function fishingStaticStationKindVisible(
  enabled: ReadonlySet<MapLegendGroupId> | undefined,
  kind: StaticStationKind,
): boolean {
  if (enabled == null) return false;
  return isFishingEntryEnabled(enabled, CATALOG_ENTRY_BY_KIND[kind]);
}

const STATIC_LAYER_BY_KIND: Record<StaticStationKind, { layer: string; hit: string }> = {
  tide_station: { layer: FISHING_STATIC_TIDE_LAYER, hit: FISHING_STATIC_TIDE_HIT_LAYER },
  harbor_met: { layer: FISHING_STATIC_HARBOR_MET_LAYER, hit: FISHING_STATIC_HARBOR_MET_HIT_LAYER },
  harbor_water_level: { layer: FISHING_STATIC_HARBOR_WL_LAYER, hit: FISHING_STATIC_HARBOR_WL_HIT_LAYER },
};

export function fishingStaticStationLayerIdsForKind(kind: FishingGisKind): string[] {
  if (kind !== 'tide_station' && kind !== 'harbor_met' && kind !== 'harbor_water_level') return [];
  return [STATIC_LAYER_BY_KIND[kind].layer];
}

export function fishingStaticStationClickLayerIds(): string[] {
  return [
    FISHING_STATIC_TIDE_LAYER,
    FISHING_STATIC_TIDE_HIT_LAYER,
    FISHING_STATIC_HARBOR_MET_LAYER,
    FISHING_STATIC_HARBOR_MET_HIT_LAYER,
    FISHING_STATIC_HARBOR_WL_LAYER,
    FISHING_STATIC_HARBOR_WL_HIT_LAYER,
  ];
}

function kindFilter(kind: FishingGisKind): FilterSpecification {
  return ['==', ['get', 'kind'], kind];
}

function addStaticKindLayers(map: MlMap, kind: StaticStationKind, before: string | undefined): void {
  const ids = STATIC_LAYER_BY_KIND[kind];
  const paint = FISHING_KIND_PAINT[kind];
  if (!map.getLayer(ids.hit)) {
    map.addLayer(
      {
        id: ids.hit,
        type: 'circle',
        source: FISHING_STATIC_STATIONS_SOURCE,
        filter: kindFilter(kind),
        layout: mapPinCircleLayout('sortKey'),
        paint: mapPinHitCirclePaint(),
      },
      before,
    );
  }
  if (!map.getLayer(ids.layer)) {
    map.addLayer(
      {
        id: ids.layer,
        type: 'circle',
        source: FISHING_STATIC_STATIONS_SOURCE,
        filter: kindFilter(kind),
        minzoom: FISHING_POINT_MIN_ZOOM,
        layout: mapPinCircleLayout('sortKey'),
        paint: mapPinCirclePaint({
          color: paint.ring ? '#ffffff' : paint.color,
          strokeColor: MAP_PIN_HALO_COLOR,
        }),
      },
      before,
    );
  }
}

export function setFishingStaticWaterStationPoints(
  map: MlMap,
  enabled: ReadonlySet<MapLegendGroupId> | undefined,
): void {
  const source = map.getSource(FISHING_STATIC_STATIONS_SOURCE) as GeoJSONSource | undefined;
  source?.setData({
    type: 'FeatureCollection',
    features: fishingStaticWaterStationFeatures(),
  });

  for (const kind of FISHING_STATIC_STATION_GIS_KINDS as StaticStationKind[]) {
    const ids = STATIC_LAYER_BY_KIND[kind];
    const visible = fishingStaticStationKindVisible(enabled, kind);
    for (const lid of [ids.layer, ids.hit]) {
      if (map.getLayer(lid)) {
        map.setLayoutProperty(lid, 'visibility', visible ? 'visible' : 'none');
      }
    }
  }
}

export function ensureFishingStaticWaterStationLayers(map: MlMap, before: string | undefined): void {
  if (!map.getSource(FISHING_STATIC_STATIONS_SOURCE)) {
    map.addSource(FISHING_STATIC_STATIONS_SOURCE, { type: 'geojson', data: EMPTY });
  }
  for (const kind of FISHING_STATIC_STATION_GIS_KINDS as StaticStationKind[]) {
    addStaticKindLayers(map, kind, before);
  }
  setFishingStaticWaterStationPoints(map, new Set());
}

export function removeFishingStaticWaterStationLayers(map: MlMap): void {
  for (const ids of Object.values(STATIC_LAYER_BY_KIND)) {
    for (const id of [ids.layer, ids.hit]) {
      if (map.getLayer(id)) map.removeLayer(id);
    }
  }
  if (map.getSource(FISHING_STATIC_STATIONS_SOURCE)) map.removeSource(FISHING_STATIC_STATIONS_SOURCE);
}