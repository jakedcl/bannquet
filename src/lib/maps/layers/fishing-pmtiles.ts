import {
  MAP_PIN_HALO_COLOR,
  mapPinCircleLayout,
  mapPinCirclePaint,
  mapPinHitCirclePaint,
  mapPinRadiusFromKindMatch,
} from '@/lib/maps/map-pin-style';
import { WATER_PIN_COLOR } from '@/lib/fishing/water-places';
import { FISHING_STATIC_STATION_GIS_KINDS } from '@/lib/maps/fishing-static-water-stations';
import {
  ensureFishingStaticWaterStationLayers,
  fishingStaticStationClickLayerIds,
  removeFishingStaticWaterStationLayers,
  setFishingStaticWaterStationPoints,
} from '@/lib/maps/fishing-static-water-stations-layer';
import { exploreMemberOverlayBeforeId } from '@/lib/maps/map-overlay-stack';
import {
  type FilterSpecification,
  type Map as MlMap,
  type MapLayerMouseEvent,
  type Popup as MlPopup,
} from 'maplibre-gl';
import {
  openMapPopupFromHits,
  popupLngLatFromFeature,
  queryMapPopupHits,
  type BuildMapPopupModel,
} from '@/lib/maps/map-popup-router';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import {
  fishingCountsUrl,
  fishingPmtilesBaseUrl,
  fishingPmtilesUrl,
} from '@/lib/maps/fishing-tiles-config';
import { applyFishingLegendVisibility, fishingVisiblePointKinds } from './fishing-legend-controls';
import {
  FISHING_LIVE_STATION_KINDS,
  fishingGisPopupModel,
  fishingParkingPopupModel,
  safeFishingPopupModel,
} from './fishing-popup';
import {
  FISHING_FILL_MIN_ZOOM,
  FISHING_GIS_FILL_KINDS,
  FISHING_GIS_LINE_KINDS,
  FISHING_GIS_POINT_KINDS,
  FISHING_GIS_POINTS_HIT_LAYER,
  FISHING_GIS_POINTS_LAYER,
  FISHING_KIND_PAINT,
  FISHING_LINE_MIN_ZOOM,
  FISHING_PARKING_LAYER,
  FISHING_POINT_MIN_ZOOM,
  FISHING_KIND_MIN_ZOOM,
  gisLayerId,
  LAKE_COLD_COLOR,
  LAKE_MIXED_COLOR,
  LAKE_WARM_COLOR,
} from './fishing-meta';
import type { FishingGisKind } from '@/lib/fishing/fishing-gis-types';

const PMTILES_SOURCE = 'bannquet-fishing-pmtiles-src';

const PMTILES_GIS_POINT_KINDS = FISHING_GIS_POINT_KINDS.filter(
  (kind) => !FISHING_STATIC_STATION_GIS_KINDS.includes(kind),
);

type PmtilesHooks = {
  popup: MlPopup | null;
  legendEnabled?: ReadonlySet<MapLegendGroupId>;
  onLegendCounts?: (counts: Record<string, number>) => void;
  countsLoaded: boolean;
  origin: string;
  click: (event: MapLayerMouseEvent) => void;
  pointerOn: () => void;
  pointerOff: () => void;
};

const stateByMap = new WeakMap<MlMap, PmtilesHooks>();
let protocolPromise: Promise<void> | null = null;

async function ensurePmtilesProtocol(): Promise<void> {
  if (protocolPromise) return protocolPromise;
  protocolPromise = (async () => {
    const maplibregl = await import('maplibre-gl');
    const { Protocol } = await import('pmtiles');
    const protocol = new Protocol();
    maplibregl.addProtocol('pmtiles', protocol.tile);
  })();
  return protocolPromise;
}

function overlayBeforeId(map: MlMap): string | undefined {
  return exploreMemberOverlayBeforeId(map);
}

function kindFilter(kind: string): FilterSpecification {
  return ['==', ['get', 'kind'], kind];
}

function pointKindFilter(kinds: readonly FishingGisKind[]): FilterSpecification {
  return ['in', ['get', 'kind'], ['literal', [...kinds]]];
}

function ensureFishingPmtilesLayers(map: MlMap, pmtilesFileUrl: string): void {
  const before = overlayBeforeId(map);

  if (!map.getSource(PMTILES_SOURCE)) {
    map.addSource(PMTILES_SOURCE, {
      type: 'vector',
      url: `pmtiles://${pmtilesFileUrl}`,
    });
  }

  for (const kind of FISHING_GIS_LINE_KINDS) {
    const id = gisLayerId(kind);
    const paint = FISHING_KIND_PAINT[kind];
    const dash = kind === 'special_regulation' || kind === 'restricted_stream' ? [2, 1] : undefined;
    if (!map.getLayer(id)) {
      map.addLayer(
        {
          id,
          type: 'line',
          source: PMTILES_SOURCE,
          'source-layer': 'fglines',
          filter: kindFilter(kind),
          minzoom: FISHING_KIND_MIN_ZOOM[kind] ?? FISHING_LINE_MIN_ZOOM,
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': paint.color,
            'line-width': kind === 'trout_reproduction'
              ? ['interpolate', ['linear'], ['zoom'], 11, 0.6, 14, 1.6]
              : ['interpolate', ['linear'], ['zoom'], 10, 1, 14, 2.5],
            'line-opacity': kind === 'trout_reproduction' ? 0.7 : 0.9,
            ...(dash ? { 'line-dasharray': dash } : {}),
          },
        },
        before,
      );
    }
  }

  for (const kind of FISHING_GIS_FILL_KINDS) {
    const id = kind === 'fish_consumption_advisory' ? `${gisLayerId(kind)}-fill` : gisLayerId(kind);
    const paint = FISHING_KIND_PAINT[kind];
    if (!map.getLayer(id)) {
      map.addLayer(
        {
          id,
          type: 'fill',
          source: PMTILES_SOURCE,
          'source-layer': 'fgpoly',
          filter: kindFilter(kind),
          minzoom: FISHING_FILL_MIN_ZOOM,
          paint: {
            'fill-color': kind === 'lake_guide'
              ? ['match', ['get', 'lakeClass'], 'cold', LAKE_COLD_COLOR, 'warm', LAKE_WARM_COLOR, LAKE_MIXED_COLOR]
              : paint.color,
            'fill-opacity': kind === 'lake_guide'
              ? ['interpolate', ['linear'], ['zoom'], 9, 0.1, 12, 0.18]
              : kind === 'fish_consumption_advisory'
                ? ['interpolate', ['linear'], ['zoom'], 9, 0.12, 12, 0.22]
                : ['interpolate', ['linear'], ['zoom'], 9, 0.16, 12, 0.28],
            'fill-outline-color': kind === 'fish_consumption_advisory' ? paint.color : 'rgba(90, 61, 46, 0.4)',
          },
        },
        before,
      );
    }
  }

  if (!map.getLayer(FISHING_GIS_POINTS_HIT_LAYER)) {
    map.addLayer(
      {
        id: FISHING_GIS_POINTS_HIT_LAYER,
        type: 'circle',
        source: PMTILES_SOURCE,
        'source-layer': 'fgpoints',
        filter: pointKindFilter(PMTILES_GIS_POINT_KINDS),
        layout: mapPinCircleLayout('sortKey'),
        paint: mapPinHitCirclePaint(4.5),
      },
      before,
    );
  }

  if (!map.getLayer(FISHING_GIS_POINTS_LAYER)) {
    const colorExpr: unknown[] = ['match', ['get', 'kind']];
    const radiusExpr: unknown[] = ['match', ['get', 'kind']];
    for (const kind of PMTILES_GIS_POINT_KINDS) {
      const paint = FISHING_KIND_PAINT[kind];
      colorExpr.push(kind, paint.ring ? '#ffffff' : paint.color);
      radiusExpr.push(kind, paint.radius ?? 4.5);
    }
    colorExpr.push(FISHING_KIND_PAINT.boat_launch.color);
    radiusExpr.push(4.5);
    map.addLayer(
      {
        id: FISHING_GIS_POINTS_LAYER,
        type: 'circle',
        source: PMTILES_SOURCE,
        'source-layer': 'fgpoints',
        filter: pointKindFilter(PMTILES_GIS_POINT_KINDS),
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
      },
      before,
    );
  }

  if (!map.getLayer(FISHING_PARKING_LAYER)) {
    map.addLayer(
      {
        id: FISHING_PARKING_LAYER,
        type: 'circle',
        source: PMTILES_SOURCE,
        'source-layer': 'fgpoints',
        filter: ['==', ['get', 'kind'], 'dec_parking'],
        minzoom: FISHING_POINT_MIN_ZOOM,
        layout: mapPinCircleLayout('sortKey'),
        paint: mapPinCirclePaint({
          color: WATER_PIN_COLOR.parking,
          sizeAtFullZoom: 4,
          strokeColor: MAP_PIN_HALO_COLOR,
        }),
      },
      before,
    );
  }
}

function interactiveLayerIds(): string[] {
  return [
    ...FISHING_GIS_LINE_KINDS.map(gisLayerId),
    ...FISHING_GIS_FILL_KINDS.map((kind) =>
      kind === 'fish_consumption_advisory' ? `${gisLayerId(kind)}-fill` : gisLayerId(kind),
    ),
    FISHING_GIS_POINTS_LAYER,
    FISHING_GIS_POINTS_HIT_LAYER,
    FISHING_PARKING_LAYER,
    ...fishingStaticStationClickLayerIds(),
  ];
}

function applyPointKindFilter(map: MlMap, enabled: ReadonlySet<MapLegendGroupId> | undefined): void {
  const kinds = (enabled ? fishingVisiblePointKinds(enabled) : [...FISHING_GIS_POINT_KINDS]).filter((kind) =>
    PMTILES_GIS_POINT_KINDS.includes(kind),
  );
  const filter = (
    kinds.length === PMTILES_GIS_POINT_KINDS.length
      ? pointKindFilter(PMTILES_GIS_POINT_KINDS)
      : ['all', pointKindFilter(PMTILES_GIS_POINT_KINDS), ['in', ['get', 'kind'], ['literal', kinds]]]
  ) as FilterSpecification;
  for (const id of [FISHING_GIS_POINTS_LAYER, FISHING_GIS_POINTS_HIT_LAYER]) {
    if (map.getLayer(id)) map.setFilter(id, filter);
  }
  const pointOn = kinds.length > 0;
  for (const id of [FISHING_GIS_POINTS_LAYER, FISHING_GIS_POINTS_HIT_LAYER]) {
    if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', pointOn ? 'visible' : 'none');
  }
}

function attachInteractions(map: MlMap): void {
  let hooks = stateByMap.get(map);
  if (hooks) {
    for (const id of interactiveLayerIds()) {
      map.off('click', id, hooks.click);
    }
  } else {
    hooks = {
      popup: null,
      countsLoaded: false,
      origin: '',
      click: () => {},
      pointerOn: () => { map.getCanvas().style.cursor = 'pointer'; },
      pointerOff: () => { map.getCanvas().style.cursor = ''; },
    };
    stateByMap.set(map, hooks);
  }

  const buildPopup: BuildMapPopupModel = (hit, lngLat) => {
    const properties = hit.feature.properties;
    if (!properties) return null;
    const at = popupLngLatFromFeature(hit.feature, lngLat);
    if (hit.layerId === FISHING_PARKING_LAYER) {
      return safeFishingPopupModel(() =>
        fishingParkingPopupModel(properties as Record<string, string>, at),
      );
    }
    if (!properties.kind) return null;
    const featureId = hit.feature.id != null ? String(hit.feature.id) : undefined;
    return safeFishingPopupModel(() =>
      fishingGisPopupModel(properties as Record<string, string>, featureId, at),
    );
  };

  async function enrichLiveStationProperties(
    properties: Record<string, string>,
    lng: number,
    lat: number,
  ): Promise<Record<string, string>> {
    const kind = properties.kind;
    if (!kind || !FISHING_LIVE_STATION_KINDS.has(kind) || (properties.detail ?? '').trim()) return properties;
    const objectId = (properties.objectId ?? '').trim();
    if (!objectId || !hooks?.origin) return properties;
    try {
      const url = new URL(`${hooks.origin}/api/fishing/station-popup`);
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

  const onClick = (event: MapLayerMouseEvent) => {
    void (async () => {
    const hits = queryMapPopupHits(map, event.point, interactiveLayerIds()).filter(
      (hit) => hit.feature.properties?.kind || hit.layerId === FISHING_PARKING_LAYER,
    );
    if (hits.length === 0) return;
    const at = popupLngLatFromFeature(hits[0]!.feature, event.lngLat);
    const props = (hits[0]!.feature.properties ?? {}) as Record<string, string>;
    const enriched = await enrichLiveStationProperties(props, at.lng, at.lat);
    if (enriched !== props) Object.assign(props, enriched);
    const popup = openMapPopupFromHits(map, at, hits, buildPopup, {
      close: () => {
        hooks!.popup?.remove();
        hooks!.popup = null;
      },
      onOpen: (opened) => {
        hooks!.popup = opened;
      },
    });
    if (popup) hooks!.popup = popup;
    })();
  };
  hooks.click = onClick;

  for (const id of interactiveLayerIds()) {
    map.off('click', id, hooks.click);
    map.on('click', id, onClick);
    map.on('mouseenter', id, hooks.pointerOn);
    map.on('mouseleave', id, hooks.pointerOff);
  }
}

function removeFishingPmtilesLayers(map: MlMap): void {
  const hooks = stateByMap.get(map);
  hooks?.popup?.remove();
  if (hooks) {
    for (const id of interactiveLayerIds()) {
      map.off('click', id, hooks.click);
      map.off('mouseenter', id, hooks.pointerOn);
      map.off('mouseleave', id, hooks.pointerOff);
    }
    stateByMap.delete(map);
  }
  for (const id of interactiveLayerIds()) {
    if (map.getLayer(id)) map.removeLayer(id);
  }
  if (map.getSource(PMTILES_SOURCE)) map.removeSource(PMTILES_SOURCE);
  removeFishingStaticWaterStationLayers(map);
}

async function loadLegendCounts(
  base: string,
  onLegendCounts?: (counts: Record<string, number>) => void,
): Promise<void> {
  try {
    const response = await fetch(fishingCountsUrl(base));
    if (!response.ok) return;
    const body = (await response.json()) as { legendCounts?: Record<string, number> };
    if (body.legendCounts) onLegendCounts?.(body.legendCounts);
  } catch {
    /* ignore */
  }
}

export function syncFishingPmtilesLayer(
  map: MlMap,
  active: boolean,
  options?: {
    origin?: string;
    legendEnabled?: ReadonlySet<MapLegendGroupId>;
    onLegendCounts?: (counts: Record<string, number>) => void;
  },
): void {
  if (!active) {
    removeFishingPmtilesLayers(map);
    return;
  }

  const base = fishingPmtilesBaseUrl();
  if (!base) return;

  void (async () => {
    await ensurePmtilesProtocol();
    const before = overlayBeforeId(map);
    ensureFishingStaticWaterStationLayers(map, before);
    ensureFishingPmtilesLayers(map, fishingPmtilesUrl(base));
    attachInteractions(map);
    const hooks = stateByMap.get(map)!;
    hooks.origin = options?.origin ?? '';
    hooks.legendEnabled = options?.legendEnabled;
    hooks.onLegendCounts = options?.onLegendCounts;
    if (options?.legendEnabled) {
      applyFishingLegendVisibility(map, options.legendEnabled);
      applyPointKindFilter(map, options.legendEnabled);
      setFishingStaticWaterStationPoints(map, options.legendEnabled);
    }
    if (!hooks.countsLoaded) {
      hooks.countsLoaded = true;
      await loadLegendCounts(base, options?.onLegendCounts);
    }
  })();
}

export function fishingPmtilesUsesGisLayers(map: MlMap): boolean {
  return map.getSource(PMTILES_SOURCE) != null;
}