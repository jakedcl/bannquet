import {
  MAP_PIN_HALO_COLOR,
  mapPinCircleLayout,
  mapPinCirclePaint,
  mapPinHitCirclePaint,
  mapPinRadiusFromKindMatch,
} from '@/lib/maps/map-pin-style';
import {
  type GeoJSONSource,
  type Map as MlMap,
  type MapLayerMouseEvent,
  type Popup as MlPopup,
} from 'maplibre-gl';
import type { FishingMapPlace, FreshwaterKind } from '@/lib/fishing/map-places';
import {
  FISHING_GIS_KINDS,
  type FishingGisKind,
  type FishingGisLoadResult,
  type FishingGisProperties,
  type FishingGisSourceId,
} from '@/lib/fishing/fishing-gis-types';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import { openMapPopup } from '@/components/map/mount-popup';
import {
  openMapPopupFromHits,
  popupLngLatFromFeature,
  queryMapPopupHits,
  type BuildMapPopupModel,
} from '@/lib/maps/map-popup-router';
import {
  applyFishingLegendVisibility,
  defaultFishingLegendEnabled,
  fishingLegendCountsForEnabled,
  fishingLegendCountsFromGis,
  fishingVisiblePointKinds,
} from './fishing-legend-controls';
import {
  FISHING_LIVE_STATION_KINDS,
  fishingGisPopupModel,
  fishingCommunityPutInPopupModel,
  fishingParkingPopupModel,
  fishingPlacePopupModel,
  safeFishingPopupModel,
} from './fishing-popup';
import {
  fishingStaticWaterStationKindCounts,
  FISHING_STATIC_STATION_GIS_KINDS,
  mergeFishingGisKindCounts,
} from '@/lib/maps/fishing-static-water-stations';
import {
  ensureFishingStaticWaterStationLayers,
  fishingStaticStationClickLayerIds,
  removeFishingStaticWaterStationLayers,
  setFishingStaticWaterStationPoints,
} from '@/lib/maps/fishing-static-water-stations-layer';
import { mergeFishingParkingFeatures } from '@/lib/fishing/fishing-parking-dedupe';
import type { ParkingArea } from '@/lib/fishing/pfr';
import type { CommunityPutIn } from '@/lib/fishing/community-put-ins';
import { WATER_PIN_COLOR } from '@/lib/fishing/water-places';
import { fishingPmtilesEnabled } from '@/lib/maps/fishing-tiles-config';
import { syncFishingPmtilesLayer } from './fishing-pmtiles';
import { syncDepthBasemapLayers } from '@/lib/maps/map-depth';
import { exploreMemberOverlayBeforeId, restackFishingMarkersAboveBasemapDecor } from '@/lib/maps/map-overlay-stack';
import {
  FISHING_FILL_MIN_ZOOM,
  FISHING_GIS_FILL_KINDS,
  FISHING_GIS_LINE_KINDS,
  FISHING_GIS_POINT_KINDS,
  FISHING_KIND_PAINT,
  FISHING_KIND_MIN_ZOOM,
  FISHING_LINE_MIN_ZOOM,
  FISHING_PARKING_LAYER,
  FISHING_PARKING_SOURCE,
  FISHING_COMMUNITY_PUTIN_LAYER,
  FISHING_COMMUNITY_PUTIN_SOURCE,
  FISHING_POINT_MIN_ZOOM,
  KINDS,
  LAKE_COLD_COLOR,
  LAKE_MIXED_COLOR,
  LAKE_WARM_COLOR,
  gisLayerId,
  gisSourceId,
  layerId,
  sourceId,
  FISHING_GIS_POINTS_LAYER,
} from './fishing-meta';

export { FishingLegend } from './FishingLegend';
export { applyFishingLegendVisibility, fishingLegendCountsFromGis } from './fishing-legend-controls';
export {
  FISHING_FILL_MIN_ZOOM,
  FISHING_INTERACTIVE_LAYER_IDS,
  FISHING_LINE_MIN_ZOOM,
  FISHING_PARKING_LAYER,
  FISHING_PARKING_SOURCE,
  FISHING_PLACE_LAYER_IDS,
  FISHING_POINT_MIN_ZOOM,
  FISHING_LEGEND_ENTRIES,
  type FishingLegendEntry,
} from './fishing-meta';

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

function putInGeoJson(putIns: CommunityPutIn[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: putIns.map((row) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [row.lng, row.lat] },
      properties: {
        name: row.title,
        who: row.who,
        href: `/pins/${row.id}`,
        thumb: row.thumbUrl ?? '',
        pinId: row.id,
      },
    })),
  };
}

function ensureCommunityPutInLayer(map: MlMap, before: string | undefined, putIns: CommunityPutIn[]): void {
  const data = putInGeoJson(putIns);
  if (!map.getSource(FISHING_COMMUNITY_PUTIN_SOURCE)) {
    map.addSource(FISHING_COMMUNITY_PUTIN_SOURCE, { type: 'geojson', data });
  } else {
    (map.getSource(FISHING_COMMUNITY_PUTIN_SOURCE) as GeoJSONSource).setData(data);
  }
  if (!map.getLayer(FISHING_COMMUNITY_PUTIN_LAYER)) {
    map.addLayer({
      id: FISHING_COMMUNITY_PUTIN_LAYER,
      type: 'circle',
      source: FISHING_COMMUNITY_PUTIN_SOURCE,
      layout: mapPinCircleLayout('sortKey'),
      paint: mapPinCirclePaint({
        color: FISHING_KIND_PAINT.boat_launch.color,
        sizeAtFullZoom: FISHING_KIND_PAINT.boat_launch.radius ?? 5,
        strokeColor: MAP_PIN_HALO_COLOR,
      }),
    }, before);
  }
}

const FISHING_GIS_POINTS_SOURCE = 'bannquet-fishing-gis-points-src';
const FISHING_GIS_POINTS_HIT = 'bannquet-fishing-gis-points-hit';
const FISHING_GIS_POINTS = FISHING_GIS_POINTS_LAYER;

type HookState = {
  closePopup: () => void;
  river: (event: MapLayerMouseEvent) => void;
  place: (event: MapLayerMouseEvent) => void;
  parking: (event: MapLayerMouseEvent) => void;
  communityPutIn: (event: MapLayerMouseEvent) => void;
  gis: (event: MapLayerMouseEvent) => void;
  abort: AbortController | null;
  timer: ReturnType<typeof setTimeout> | null;
  parkingAreas: ParkingArea[];
  lastGood: Map<FishingGisSourceId, FishingGisLoadResult>;
  onLegendCounts?: (counts: Record<string, number>) => void;
  putIns: CommunityPutIn[];
  placeCounts: { river: number; lake: number; stocking: number; parking: number; putIns: number };
  /** Legend rows currently on; undefined until the screen passes them (then every kind is drawn). */
  legendEnabled?: ReadonlySet<MapLegendGroupId>;
  /** Last viewport response, kept so a legend change can redraw the points without another request. */
  lastBody: FishingGisLoadResult | null;
  origin: string;
};

const hooks = new WeakMap<MlMap, HookState>();

function placePoints(places: FishingMapPlace[], kind: FreshwaterKind) {
  return {
    type: 'FeatureCollection' as const,
    features: places.flatMap((place) => {
      if (place.kind !== kind) return [];
      return [{
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [place.lng, place.lat] },
        properties: {
          id: place.id,
          kind: place.kind,
          name: place.name,
          status: place.status ?? '',
          href:
            place.kind === 'River' && place.site
              ? `/fishing/${place.site}`
              : (place.href ?? ''),
          external: place.external ? 'true' : 'false',
          site: place.site ?? '',
          flow: place.flow ?? '',
          flowAt: place.flowAt ?? '',
        },
      }];
    }),
  };
}

/** Where a popup opens and which coordinates its related links use: the point itself, else where it was tapped. */
function popupPoint(event: MapLayerMouseEvent): { lng: number; lat: number } {
  const geometry = event.features?.[0]?.geometry;
  if (geometry?.type === 'Point') {
    const [lng, lat] = geometry.coordinates as [number, number];
    return { lng, lat };
  }
  return { lng: event.lngLat.lng, lat: event.lngLat.lat };
}

function overlayBeforeId(map: MlMap): string | undefined {
  return exploreMemberOverlayBeforeId(map);
}

function byKind(features: GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[]) {
  const buckets = Object.fromEntries(FISHING_GIS_KINDS.map((k) => [k, [] as GeoJSON.Feature[]])) as Record<
    FishingGisKind,
    GeoJSON.Feature[]
  >;
  for (const feature of features) {
    const kind = feature.properties?.kind;
    if (kind && kind in buckets) buckets[kind].push(feature);
  }
  return buckets;
}

function ensureGisLayers(map: MlMap): void {
  const before = overlayBeforeId(map);

  for (const kind of FISHING_GIS_LINE_KINDS) {
    const id = gisLayerId(kind);
    const src = gisSourceId(kind);
    const paint = FISHING_KIND_PAINT[kind];
    const dash = kind === 'special_regulation' || kind === 'restricted_stream' ? [2, 1] : undefined;
    if (!map.getSource(src)) map.addSource(src, { type: 'geojson', data: EMPTY });
    if (!map.getLayer(id)) {
      map.addLayer({
        id,
        type: 'line',
        source: src,
        minzoom: FISHING_KIND_MIN_ZOOM[kind] ?? FISHING_LINE_MIN_ZOOM,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': paint.color,
          // "Wild trout reproduce" is a thin background line under the named trout waters.
          'line-width': kind === 'trout_reproduction'
            ? ['interpolate', ['linear'], ['zoom'], 11, 0.6, 14, 1.6]
            : ['interpolate', ['linear'], ['zoom'], 10, 1, 14, 2.5],
          'line-opacity': kind === 'trout_reproduction' ? 0.7 : 0.9,
          ...(dash ? { 'line-dasharray': dash } : {}),
        },
      }, before);
    }
  }

  for (const kind of FISHING_GIS_FILL_KINDS) {
    const id = kind === 'fish_consumption_advisory' ? `${gisLayerId(kind)}-fill` : gisLayerId(kind);
    const src = gisSourceId(kind);
    const paint = FISHING_KIND_PAINT[kind];
  if (!map.getSource(src)) map.addSource(src, { type: 'geojson', data: EMPTY });
    if (!map.getLayer(id)) {
      map.addLayer({
        id,
        type: 'fill',
        source: src,
        minzoom: FISHING_FILL_MIN_ZOOM,
        paint: {
          'fill-color': kind === 'lake_guide'
            ? ['match', ['get', 'lakeClass'], 'cold', LAKE_COLD_COLOR, 'warm', LAKE_WARM_COLOR, LAKE_MIXED_COLOR]
            : paint.color,
          // Lake guide is a quiet background tint, lighter than the other fills.
          'fill-opacity': kind === 'lake_guide'
            ? ['interpolate', ['linear'], ['zoom'], 9, 0.1, 12, 0.18]
            : kind === 'fish_consumption_advisory'
              ? ['interpolate', ['linear'], ['zoom'], 9, 0.12, 12, 0.22]
              : ['interpolate', ['linear'], ['zoom'], 9, 0.16, 12, 0.28],
          'fill-outline-color': kind === 'fish_consumption_advisory' ? paint.color : 'rgba(90, 61, 46, 0.4)',
        },
      }, before);
    }
  }

  if (!map.getSource(FISHING_GIS_POINTS_SOURCE)) {
    map.addSource(FISHING_GIS_POINTS_SOURCE, {
      type: 'geojson',
      data: EMPTY,
    });
  }
  if (!map.getLayer(FISHING_GIS_POINTS_HIT)) {
    map.addLayer({
      id: FISHING_GIS_POINTS_HIT,
      type: 'circle',
      source: FISHING_GIS_POINTS_SOURCE,
      layout: mapPinCircleLayout('sortKey'),
      paint: mapPinHitCirclePaint(4.5),
    }, before);
  }
  if (!map.getLayer(FISHING_GIS_POINTS)) {
    const colorExpr: unknown[] = ['match', ['get', 'kind']];
    const radiusExpr: unknown[] = ['match', ['get', 'kind']];
    for (const kind of FISHING_GIS_POINT_KINDS) {
      const paint = FISHING_KIND_PAINT[kind];
      colorExpr.push(kind, paint.ring ? '#ffffff' : paint.color);
      radiusExpr.push(kind, paint.radius ?? 4.5);
    }
    colorExpr.push(FISHING_KIND_PAINT.boat_launch.color);
    radiusExpr.push(4.5);
    map.addLayer({
      id: FISHING_GIS_POINTS,
      type: 'circle',
      source: FISHING_GIS_POINTS_SOURCE,
      minzoom: FISHING_POINT_MIN_ZOOM,
      layout: mapPinCircleLayout('sortKey'),
      paint: {
        'circle-color': colorExpr as never,
        'circle-radius': mapPinRadiusFromKindMatch(radiusExpr as never),
        'circle-stroke-width': [
          'case',
          ['==', ['get', 'kind'], 'stocking_planned'],
          2.5,
          1,
        ],
        'circle-stroke-color': [
          'match',
          ['get', 'kind'],
          'stocking_planned', FISHING_KIND_PAINT.stocking_planned.color,
          'fish_consumption_advisory', FISHING_KIND_PAINT.fish_consumption_advisory.color,
          MAP_PIN_HALO_COLOR,
        ] as never,
      },
    }, before);
  }
  for (const kind of FISHING_GIS_POINT_KINDS) {
    const src = gisSourceId(kind);
    if (!map.getSource(src)) map.addSource(src, { type: 'geojson', data: EMPTY });
  }
  restackFishingMarkersAboveBasemapDecor(map);
}

/** Draws the point kinds whose legend row is on (all of them until the screen has passed its rows). */
const SKIP_VIEWPORT_STATION_KINDS = new Set<FishingGisKind>(FISHING_STATIC_STATION_GIS_KINDS);

function setGisPoints(map: MlMap, state: HookState): void {
  if (!state.lastBody) return;
  const buckets = byKind(state.lastBody.features);
  const drawn = state.legendEnabled ? new Set<FishingGisKind>(fishingVisiblePointKinds(state.legendEnabled)) : null;
  const features = FISHING_GIS_POINT_KINDS
    .filter((kind) => !SKIP_VIEWPORT_STATION_KINDS.has(kind))
    .filter((kind) => !drawn || drawn.has(kind))
    .flatMap((kind) => buckets[kind] as GeoJSON.Feature[]);
  (map.getSource(FISHING_GIS_POINTS_SOURCE) as GeoJSONSource | undefined)?.setData({
    type: 'FeatureCollection',
    features,
  });
}

/** Applies the legend rows: layer visibility, plus which point kinds the shared (clustered) point source holds. */
function applyLegend(map: MlMap, state: HookState, enabled: ReadonlySet<MapLegendGroupId>): void {
  const before = state.legendEnabled;
  state.legendEnabled = enabled;
  applyFishingLegendVisibility(map, enabled);
  setFishingStaticWaterStationPoints(map, enabled);
  const sameRows = before != null && before.size === enabled.size && [...enabled].every((id) => before.has(id));
  if (!sameRows) setGisPoints(map, state);
}

function applyGisData(map: MlMap, body: FishingGisLoadResult, state: HookState): void {
  const buckets = byKind(body.features);
  for (const kind of FISHING_GIS_KINDS) {
    if (kind === 'dec_parking') continue;
    if (FISHING_GIS_POINT_KINDS.includes(kind)) continue;
    const src = gisSourceId(kind);
    (map.getSource(src) as GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: buckets[kind],
    });
  }

  state.lastBody = body;
  setGisPoints(map, state);

  const parkingMerged = mergeFishingParkingFeatures(
    state.parkingAreas,
    buckets.dec_parking as GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[],
  );
  (map.getSource(FISHING_PARKING_SOURCE) as GeoJSONSource | undefined)?.setData({
    type: 'FeatureCollection',
    features: parkingMerged,
  });
  state.placeCounts.parking = parkingMerged.length;
  state.placeCounts.putIns = state.putIns.length;
  const staticCounts = fishingStaticWaterStationKindCounts();
  const mergedKindCounts = mergeFishingGisKindCounts(staticCounts, body.counts ?? {});
  state.onLegendCounts?.(
    fishingLegendCountsForEnabled(state.legendEnabled ?? defaultFishingLegendEnabled(), mergedKindCounts, state.placeCounts),
  );
}

function gisLayerIdForStyle(kind: FishingGisKind, geometry: 'fill' | 'point' | 'line'): string {
  if (kind === 'fish_consumption_advisory' && geometry === 'fill') {
    return `${gisLayerId(kind)}-fill`;
  }
  return gisLayerId(kind);
}

function gisClickLayerIds(): string[] {
  return [
    ...FISHING_GIS_LINE_KINDS.map(gisLayerId),
    ...FISHING_GIS_FILL_KINDS.map((kind) => gisLayerIdForStyle(kind, 'fill')),
    FISHING_GIS_POINTS_HIT,
    FISHING_GIS_POINTS,
  ];
}

function allFishingClickLayerIds(): string[] {
  return [
    layerId('River'),
    layerId('Lake'),
    layerId('Stocking'),
    FISHING_PARKING_LAYER,
    FISHING_COMMUNITY_PUTIN_LAYER,
    ...fishingStaticStationClickLayerIds(),
    ...gisClickLayerIds(),
  ];
}

async function enrichLiveStationProperties(
  properties: Record<string, string>,
  origin: string,
  lng: number,
  lat: number,
): Promise<Record<string, string>> {
  const kind = properties.kind;
  if (!kind || !FISHING_LIVE_STATION_KINDS.has(kind) || (properties.detail ?? '').trim()) return properties;
  const objectId = (properties.objectId ?? '').trim();
  if (!objectId) return properties;
  try {
    const url = new URL(`${origin}/api/fishing/station-popup`);
    url.searchParams.set('kind', kind);
    url.searchParams.set('objectId', objectId);
    url.searchParams.set('lon', String(lng));
    url.searchParams.set('lat', String(lat));
    if (properties.name) url.searchParams.set('name', properties.name);
    const response = await fetch(url);
    if (!response.ok) return properties;
    const body = (await response.json()) as { detail?: string; sourceNote?: string };
    return {
      ...properties,
      ...(body.detail != null ? { detail: body.detail } : {}),
      ...(body.sourceNote != null ? { sourceNote: body.sourceNote } : {}),
    };
  } catch {
    return properties;
  }
}

async function fetchGisViewport(map: MlMap, origin: string): Promise<void> {
  if (fishingPmtilesEnabled()) return;
  const state = hooks.get(map);
  if (!state) return;
  const bounds = map.getBounds();
  const bbox = `${bounds.getWest()},${bounds.getSouth()},${bounds.getEast()},${bounds.getNorth()}`;
  state.abort?.abort();
  const abort = new AbortController();
  state.abort = abort;

  try {
    const url = new URL(`${origin}/api/fishing/viewport`);
    url.searchParams.set('bbox', bbox);
    url.searchParams.set('zoom', String(Math.round(map.getZoom())));
    const response = await fetch(url, { signal: abort.signal });
    if (!response.ok) throw new Error(`fishing viewport: ${response.status}`);
    const merged = (await response.json()) as FishingGisLoadResult;
    if (abort.signal.aborted) return;
    state.lastGood.clear();
    applyGisData(map, merged, state);
  } catch {
    /* aborted */
  }
}

function scheduleGisFetch(map: MlMap, origin: string): void {
  const state = hooks.get(map);
  if (!state) return;
  if (state.timer) clearTimeout(state.timer);
  state.timer = setTimeout(() => {
    state.timer = null;
    void fetchGisViewport(map, origin);
  }, 350);
}

function detachHooks(map: MlMap): void {
  const state = hooks.get(map);
  if (!state) return;
  map.off('click', layerId('River'), state.river);
  for (const kind of ['Lake', 'Stocking'] as const) {
    map.off('click', layerId(kind), state.place);
  }
  map.off('click', FISHING_PARKING_LAYER, state.parking);
  map.off('click', FISHING_COMMUNITY_PUTIN_LAYER, state.communityPutIn);
  for (const id of gisClickLayerIds()) {
    map.off('click', id, state.gis);
  }
  if (state.timer) clearTimeout(state.timer);
  state.abort?.abort();
  state.closePopup();
  hooks.delete(map);
}

function removeGisLayers(map: MlMap): void {
  for (const lid of [FISHING_GIS_POINTS_HIT, FISHING_GIS_POINTS]) {
    if (map.getLayer(lid)) map.removeLayer(lid);
  }
  if (map.getSource(FISHING_GIS_POINTS_SOURCE)) map.removeSource(FISHING_GIS_POINTS_SOURCE);
  for (const kind of FISHING_GIS_KINDS) {
    const id = gisLayerId(kind);
    const src = gisSourceId(kind);
    if (map.getLayer(id)) map.removeLayer(id);
    if (kind === 'fish_consumption_advisory' && map.getLayer(`${id}-fill`)) map.removeLayer(`${id}-fill`);
    if (map.getSource(src)) map.removeSource(src);
  }
}

function removePlaceLayers(map: MlMap): void {
  detachHooks(map);
  for (const kind of KINDS) {
    const id = layerId(kind.id);
    if (map.getLayer(id)) map.removeLayer(id);
    const src = sourceId(kind.id);
    if (map.getSource(src)) map.removeSource(src);
  }
  if (map.getLayer(FISHING_PARKING_LAYER)) map.removeLayer(FISHING_PARKING_LAYER);
  if (map.getSource(FISHING_PARKING_SOURCE)) map.removeSource(FISHING_PARKING_SOURCE);
  if (map.getLayer(FISHING_COMMUNITY_PUTIN_LAYER)) map.removeLayer(FISHING_COMMUNITY_PUTIN_LAYER);
  if (map.getSource(FISHING_COMMUNITY_PUTIN_SOURCE)) map.removeSource(FISHING_COMMUNITY_PUTIN_SOURCE);
  removeGisLayers(map);
  removeFishingStaticWaterStationLayers(map);
}

export function removeFishingMapLayer(map: MlMap): void {
  syncFishingPmtilesLayer(map, false);
  syncDepthBasemapLayers(map, false, '');
  removePlaceLayers(map);
}

type MapWithFish = MlMap & { __fishMove?: () => void; __fishOrigin?: string };

export function addFishingMapLayer(
  map: MlMap,
  options: {
    origin: string
    places: FishingMapPlace[]
    parking?: ParkingArea[]
    putIns?: CommunityPutIn[]
    onRiverSite?: (site: string) => void
    onLegendCounts?: (counts: Record<string, number>) => void
    legendEnabled?: ReadonlySet<MapLegendGroupId>
  },
): void {
  const before = overlayBeforeId(map);
  syncDepthBasemapLayers(map, true, options.origin);
  const useGisTiles = fishingPmtilesEnabled();
  ensureFishingStaticWaterStationLayers(map, before);
  if (!useGisTiles) {
    ensureGisLayers(map);
  } else {
    syncFishingPmtilesLayer(map, true, {
      origin: options.origin,
      legendEnabled: options.legendEnabled,
      onLegendCounts: (tileRowCounts) => {
        const placeCounts = {
          river: options.places.filter((row) => row.kind === 'River').length,
          lake: options.places.filter((row) => row.kind === 'Lake').length,
          stocking: options.places.filter((row) => row.kind === 'Stocking').length,
          putIns: options.putIns?.length ?? 0,
        };
        const merged = { ...tileRowCounts };
        for (const row of ['conditions', 'access', 'trout', 'stocked', 'rules', 'lakes', 'ocean', 'picks'] as const) {
          if (merged[row] == null) merged[row] = 0;
        }
        if (placeCounts.river) merged.conditions = (merged.conditions ?? 0) + placeCounts.river;
        if (placeCounts.lake) merged.lakes = (merged.lakes ?? 0) + placeCounts.lake;
        if (placeCounts.stocking) merged.stocked = (merged.stocked ?? 0) + placeCounts.stocking;
        if (placeCounts.putIns) merged.access = (merged.access ?? 0) + placeCounts.putIns;
        options.onLegendCounts?.(merged);
      },
    });
  }

  for (const layer of KINDS) {
    const src = sourceId(layer.id);
    const id = layerId(layer.id);
    const data = placePoints(options.places, layer.id);
    if (!map.getSource(src)) map.addSource(src, { type: 'geojson', data });
    else (map.getSource(src) as GeoJSONSource).setData(data);
    if (!map.getLayer(id)) {
      map.addLayer({
        id,
        type: 'circle',
        source: src,
        layout: mapPinCircleLayout('sortKey'),
        paint: mapPinCirclePaint({
          color: WATER_PIN_COLOR[layer.id],
          sizeAtFullZoom: layer.radius,
          strokeColor: MAP_PIN_HALO_COLOR,
        }),
      }, before);
    } else {
      map.moveLayer(id, before);
    }
  }

  if (!useGisTiles) {
    if (!map.getSource(FISHING_PARKING_SOURCE)) map.addSource(FISHING_PARKING_SOURCE, { type: 'geojson', data: EMPTY });
    if (!map.getLayer(FISHING_PARKING_LAYER)) {
      map.addLayer({
        id: FISHING_PARKING_LAYER,
        type: 'circle',
        source: FISHING_PARKING_SOURCE,
        minzoom: FISHING_POINT_MIN_ZOOM,
        layout: mapPinCircleLayout('sortKey'),
        paint: mapPinCirclePaint({
          color: WATER_PIN_COLOR.parking,
          sizeAtFullZoom: 4,
          strokeColor: MAP_PIN_HALO_COLOR,
        }),
      }, before);
    }
  }

  ensureCommunityPutInLayer(map, before, options.putIns ?? []);

  restackFishingMarkersAboveBasemapDecor(map);

  detachHooks(map);
  let current: MlPopup | null = null;
  const closePopup = () => {
    current?.remove();
    current = null;
  };

  const buildFishingPopup: BuildMapPopupModel = (hit, lngLat) => {
    const properties = (hit.feature.properties ?? {}) as Record<string, string>;
    const at = popupLngLatFromFeature(hit.feature, lngLat);
    const layer = hit.layerId;
    if (layer === layerId('River') || layer === layerId('Lake') || layer === layerId('Stocking')) {
      return safeFishingPopupModel(() => fishingPlacePopupModel(properties, at));
    }
    if (layer === FISHING_PARKING_LAYER) {
      return safeFishingPopupModel(() => fishingParkingPopupModel(properties, at));
    }
    if (layer === FISHING_COMMUNITY_PUTIN_LAYER) {
      return safeFishingPopupModel(() => fishingCommunityPutInPopupModel(properties, at));
    }
    if (!properties.kind) return null;
    const featureId = hit.feature.id != null ? String(hit.feature.id) : undefined;
    return safeFishingPopupModel(() => fishingGisPopupModel(properties, featureId, at));
  };

  const onMapFeatureClick = (event: MapLayerMouseEvent) => {
    void (async () => {
      const hits = queryMapPopupHits(map, event.point, allFishingClickLayerIds());
      if (hits.length === 0) return;
      const top = hits[0]!;
      if (top.layerId === layerId('River')) {
        const site = top.feature.properties?.site;
        if (typeof site === 'string' && site && options.onRiverSite) {
          options.onRiverSite(site);
          return;
        }
      }
      const point = popupPoint(event);
      const props = (top.feature.properties ?? {}) as Record<string, string>;
      const enriched = await enrichLiveStationProperties(
        props,
        options.origin,
        point.lng,
        point.lat,
      );
      if (enriched !== props) Object.assign(props, enriched);
      const popup = openMapPopupFromHits(map, point, hits, buildFishingPopup, {
        close: closePopup,
        onOpen: (opened) => {
          current = opened;
        },
      });
      if (popup) current = popup;
    })();
  };
  const pointerOn = () => { map.getCanvas().style.cursor = 'pointer'; };
  const pointerOff = () => { map.getCanvas().style.cursor = ''; };

  const river = onMapFeatureClick;
  const place = onMapFeatureClick;
  const onParking = onMapFeatureClick;
  const onCommunityPutIn = onMapFeatureClick;
  const onGis = onMapFeatureClick;

  map.on('click', layerId('River'), river);
  for (const kind of ['Lake', 'Stocking'] as const) {
    map.on('click', layerId(kind), place);
    map.on('mouseenter', layerId(kind), pointerOn);
    map.on('mouseleave', layerId(kind), pointerOff);
  }
  map.on('mouseenter', layerId('River'), pointerOn);
  map.on('mouseleave', layerId('River'), pointerOff);
  if (!useGisTiles) {
    map.on('click', FISHING_PARKING_LAYER, onParking);
    map.on('mouseenter', FISHING_PARKING_LAYER, pointerOn);
    map.on('mouseleave', FISHING_PARKING_LAYER, pointerOff);
  }
  map.on('click', FISHING_COMMUNITY_PUTIN_LAYER, onCommunityPutIn);
  map.on('mouseenter', FISHING_COMMUNITY_PUTIN_LAYER, pointerOn);
  map.on('mouseleave', FISHING_COMMUNITY_PUTIN_LAYER, pointerOff);
  for (const id of [
    ...fishingStaticStationClickLayerIds(),
    ...(useGisTiles ? [] : gisClickLayerIds()),
  ]) {
    map.on('click', id, onGis);
    map.on('mouseenter', id, pointerOn);
    map.on('mouseleave', id, pointerOff);
  }
  if (!useGisTiles) {
    for (const id of gisClickLayerIds()) {
      map.on('click', id, onGis);
      map.on('mouseenter', id, pointerOn);
      map.on('mouseleave', id, pointerOff);
    }
  }

  const putIns = options.putIns ?? [];
  const placeCounts = {
    river: options.places.filter((row) => row.kind === 'River').length,
    lake: options.places.filter((row) => row.kind === 'Lake').length,
    stocking: options.places.filter((row) => row.kind === 'Stocking').length,
    parking: options.parking?.length ?? 0,
    putIns: putIns.length,
  };
  hooks.set(map, {
    closePopup,
    river,
    place,
    parking: onParking,
    communityPutIn: onCommunityPutIn,
    gis: onGis,
    abort: null,
    timer: null,
    parkingAreas: options.parking ?? [],
    putIns,
    lastGood: new Map(),
    onLegendCounts: options.onLegendCounts,
    placeCounts,
    legendEnabled: options.legendEnabled,
    lastBody: null,
    origin: options.origin,
  });
  options.onLegendCounts?.(
    fishingLegendCountsForEnabled(
      options.legendEnabled ?? defaultFishingLegendEnabled(),
      fishingStaticWaterStationKindCounts(),
      placeCounts,
    ),
  );
  if (options.legendEnabled) {
    applyLegend(map, hooks.get(map)!, options.legendEnabled);
    if (useGisTiles) {
      syncFishingPmtilesLayer(map, true, {
        origin: options.origin,
        legendEnabled: options.legendEnabled,
        onLegendCounts: options.onLegendCounts,
      });
    }
  }
  if (!useGisTiles) void fetchGisViewport(map, options.origin);
}

export function tryOpenFishingPutInPopup(map: MlMap, pinId: string): boolean {
  const state = hooks.get(map);
  if (!state) return false;
  const row = state.putIns.find((putIn) => putIn.id === pinId);
  if (!row) return false;
  state.closePopup();
  const props = {
    name: row.title,
    who: row.who,
    href: `/pins/${row.id}`,
    thumb: row.thumbUrl ?? '',
  };
  openMapPopup(
    map,
    { lng: row.lng, lat: row.lat },
    safeFishingPopupModel(() => fishingCommunityPutInPopupModel(props, { lng: row.lng, lat: row.lat })),
  );
  return true;
}

export function syncFishingMapLayer(
  map: MlMap,
  active: boolean,
  options: {
    origin: string
    places: FishingMapPlace[]
    parking?: ParkingArea[]
    putIns?: CommunityPutIn[]
    onRiverSite?: (site: string) => void
    onLegendCounts?: (counts: Record<string, number>) => void
    legendEnabled?: ReadonlySet<MapLegendGroupId>
  },
): void {
  const m = map as MapWithFish;
  if (!active) {
    if (m.__fishMove) {
      map.off('moveend', m.__fishMove);
      m.__fishMove = undefined;
      m.__fishOrigin = undefined;
    }
    removeFishingMapLayer(map);
    return;
  }

  if (!hooks.get(map)) {
    addFishingMapLayer(map, options);
  } else {
    const state = hooks.get(map)!;
    // The map can open before the pins have loaded: put the pins in the sources as they arrive.
    for (const layer of KINDS) {
      const src = map.getSource(sourceId(layer.id)) as GeoJSONSource | undefined;
      src?.setData(placePoints(options.places, layer.id));
    }
    const parkingChanged = state.parkingAreas.length !== (options.parking?.length ?? 0);
    const putInsChanged = state.putIns.length !== (options.putIns?.length ?? 0);
    state.parkingAreas = options.parking ?? [];
    state.putIns = options.putIns ?? [];
    ensureCommunityPutInLayer(map, overlayBeforeId(map), state.putIns);
    state.onLegendCounts = options.onLegendCounts;
    state.placeCounts = {
      river: options.places.filter((row) => row.kind === 'River').length,
      lake: options.places.filter((row) => row.kind === 'Lake').length,
      stocking: options.places.filter((row) => row.kind === 'Stocking').length,
      parking: options.parking?.length ?? 0,
      putIns: state.putIns.length,
    };
    options.onLegendCounts?.(
      fishingLegendCountsForEnabled(
        options.legendEnabled ?? state.legendEnabled ?? defaultFishingLegendEnabled(),
        fishingStaticWaterStationKindCounts(),
        state.placeCounts,
      ),
    );
    if (options.legendEnabled) {
      applyLegend(map, state, options.legendEnabled);
      if (fishingPmtilesEnabled()) {
        syncFishingPmtilesLayer(map, true, {
          origin: options.origin,
          legendEnabled: options.legendEnabled,
          onLegendCounts: options.onLegendCounts,
        });
      }
    }
    if (parkingChanged && !fishingPmtilesEnabled()) scheduleGisFetch(map, options.origin);
    else if (putInsChanged) {
      const staticCounts = fishingStaticWaterStationKindCounts();
      const mergedKindCounts = mergeFishingGisKindCounts(staticCounts, state.lastBody?.counts ?? {});
      state.onLegendCounts?.(
        fishingLegendCountsForEnabled(state.legendEnabled ?? defaultFishingLegendEnabled(), mergedKindCounts, state.placeCounts),
      );
    }
  }

  if (!m.__fishMove) {
    m.__fishOrigin = options.origin;
    m.__fishMove = () => {
      if (m.__fishOrigin && !fishingPmtilesEnabled()) scheduleGisFetch(map, m.__fishOrigin);
    };
    if (!fishingPmtilesEnabled()) map.on('moveend', m.__fishMove);
  } else {
    m.__fishOrigin = options.origin;
  }
}