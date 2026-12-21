import { openMapPopup } from '@/components/map/mount-popup';
import { openMapPopupFromHits, type BuildMapPopupModel } from '@/lib/maps/map-popup-router';
import { weatherAlertPopupModel, weatherPopupModel } from '@/lib/maps/objects/weather-popup';
import type { MapPopupModel } from '@/lib/maps/popup-model';
import { RADAR_LOOP, radarFrameTimes, weatherRasterTiles } from '@/lib/maps/weather-raster-tiles';
import { NEUTRAL_PIN_COLOR } from '@/lib/maps/map';
import {
  WEATHER_MAP_AVALANCHE_FILL,
  WEATHER_MAP_AVALANCHE_LINE,
  WEATHER_MAP_OVERLAY_FILLS,
  WEATHER_MAP_PIN_COLORS,
} from '@/lib/maps/objects/weather-map-paint';
import { hasMapLocation, pointFromGeometry } from '@/lib/maps/objects/location';
import { objectMatchesWeatherLegend } from '@/lib/maps/objects/weather-legend';
import type { MapLegendGroupId, MapObject } from '@/lib/maps/objects/types';
import type { GeoJSONSource, Map as MlMap, MapLayerMouseEvent, Popup } from 'maplibre-gl';
import { exploreMemberOverlayBeforeId } from '@/lib/maps/map-overlay-stack';
import {
  MAP_PIN_HALO_COLOR,
  mapPinCircleLayout,
  mapPinCirclePaint,
  mapPinHitCirclePaint,
} from '@/lib/maps/map-pin-style';
import { mountWpcWssiLayers, setWpcWssiGeoJson, WSSI_FILL_LAYER_ID } from '@/lib/maps/wpc-wssi-map-layers';

/**
 * The weather map's own layers (points you tap, shaded areas, the background picture), drawn on the shared map
 * host. `mountWeatherLayers` adds them and returns the function that takes every one of them away again.
 */

const BACKGROUND_PREFIX = 'wm-background-';
const SOURCES = ['wm-points', 'wm-avalanche', 'wm-alerts', 'wm-zones', 'wm-spc'];
const LAYERS = [
  'wm-point-hit', 'wm-point', 'wm-avalanche-fill', 'wm-avalanche-line',
  'wm-alerts-fill', 'wm-alerts-line', 'wm-zones-fill', 'wm-zones-line', 'wm-spc-fill', 'wm-spc-line',
];

const WEATHER_PIN_SORT: Record<string, number> = {
  'weather-place': 100,
  'weather-station': 90,
  'weather-webcam': 85,
  'weather-snow': 80,
  'weather-avg': 75,
  'weather-forecast': 70,
  'weather-lsr': 65,
  'weather-observation': 60,
};

export type WeatherGeoLayers = Partial<Record<MapLegendGroupId, GeoJSON.FeatureCollection>>;

function featuresForObjects(objects: MapObject[], enabled: ReadonlySet<MapLegendGroupId>): GeoJSON.Feature[] {
  return objects.flatMap((object) => {
    if (!objectMatchesWeatherLegend(object, enabled)) return [];
    if (!hasMapLocation(object)) return [];
    const pt = pointFromGeometry(object.geometry);
    if (!pt) return [];
    return [{
      type: 'Feature' as const,
      id: `${object.type}:${object.id}`,
      geometry: { type: 'Point' as const, coordinates: [pt.lng, pt.lat] },
      properties: {
        id: object.id,
        type: object.type,
        name: object.name,
        href: object.link,
        detail: object.liveDetail ?? object.status ?? '',
        stationKind: object.type === 'weather-station' && object.liveDetail ? (object.status ?? '') : '',
        liveDetail: object.liveDetail ?? '',
        source: object.source,
        color: WEATHER_MAP_PIN_COLORS[object.type] ?? NEUTRAL_PIN_COLOR,
        sortKey: WEATHER_PIN_SORT[object.type] ?? 50,
      },
    }];
  });
}

function polygonCollection(objects: MapObject[], enabled: ReadonlySet<MapLegendGroupId>, type: string): GeoJSON.FeatureCollection {
  const features = objects.flatMap((object) => {
    if (object.type !== type || !objectMatchesWeatherLegend(object, enabled)) return [];
    if (object.geometry.kind !== 'polygon') return [];
    return [{
      type: 'Feature' as const,
      properties: { id: object.id, name: object.name, href: object.link, source: object.source },
      geometry: { type: 'Polygon' as const, coordinates: object.geometry.coordinates },
    }];
  });
  return { type: 'FeatureCollection', features };
}

export function mountWeatherLayers(map: MlMap, options: { delegatePopupClicks?: boolean } = {}): () => void {
  const before = exploreMemberOverlayBeforeId(map);
  const addLayer = (layer: Parameters<MlMap['addLayer']>[0]) => map.addLayer(layer, before);
  let popup: Popup | null = null;
  const handlers: Array<() => void> = [];
  const on = (type: 'click' | 'mouseenter' | 'mouseleave', layer: string, listener: (event: MapLayerMouseEvent) => void) => {
    map.on(type, layer, listener);
    handlers.push(() => map.off(type, layer, listener));
  };

  map.addSource('wm-points', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
    promoteId: 'id',
  });
  addLayer({
    id: 'wm-point-hit',
    type: 'circle',
    source: 'wm-points',
    layout: mapPinCircleLayout('sortKey'),
    paint: mapPinHitCirclePaint(),
  });
  addLayer({
    id: 'wm-point',
    type: 'circle',
    source: 'wm-points',
    layout: mapPinCircleLayout('sortKey'),
    paint: mapPinCirclePaint({
      color: ['get', 'color'],
      strokeColor: MAP_PIN_HALO_COLOR,
    }),
  });
  map.addSource('wm-avalanche', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  addLayer({
    id: 'wm-avalanche-fill',
    type: 'fill',
    source: 'wm-avalanche',
    paint: { 'fill-color': WEATHER_MAP_AVALANCHE_FILL, 'fill-opacity': 0.2 },
  });
  addLayer({
    id: 'wm-avalanche-line',
    type: 'line',
    source: 'wm-avalanche',
    paint: { 'line-color': WEATHER_MAP_AVALANCHE_LINE, 'line-width': 2 },
  });
  for (const [id, color] of [
    ['wm-alerts', WEATHER_MAP_OVERLAY_FILLS.alerts],
    ['wm-zones', WEATHER_MAP_OVERLAY_FILLS.zones],
    ['wm-spc', WEATHER_MAP_OVERLAY_FILLS.spc],
  ] as const) {
    map.addSource(id, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    addLayer({
      id: `${id}-fill`,
      type: 'fill',
      source: id,
      paint: { 'fill-color': color, 'fill-opacity': 0.25 },
    });
    addLayer({
      id: `${id}-line`,
      type: 'line',
      source: id,
      paint: { 'line-color': color, 'line-width': 1.5 },
    });
  }

  const showModel = (lngLat: { lng: number; lat: number }, model: MapPopupModel) => {
    popup?.remove();
    popup = openMapPopup(map, lngLat, model);
  };

  const pointLayers = ['wm-point-hit', 'wm-point'];
  const buildWeatherPointPopup: BuildMapPopupModel = (hit, lngLat) => {
    const props = (hit.feature.properties ?? {}) as Record<string, string>;
    const [lng, lat] =
      hit.feature.geometry?.type === 'Point'
        ? [(hit.feature.geometry as GeoJSON.Point).coordinates[0]!, (hit.feature.geometry as GeoJSON.Point).coordinates[1]!]
        : [lngLat.lng, lngLat.lat];
    return weatherPopupModel({
      type: props.type ?? '',
      name: props.name ?? 'Details',
      href: props.href ?? null,
      detail: props.detail || null,
      stationKind: props.stationKind || null,
      liveDetail: props.liveDetail || null,
      source: props.source || null,
      objectId: props.id || null,
      lat,
      lng,
    });
  };
  if (!options.delegatePopupClicks) {
    on('click', 'wm-point-hit', (event) => {
      const hits = map
        .queryRenderedFeatures(event.point, { layers: pointLayers.filter((id) => Boolean(map.getLayer(id))) })
        .map((feature) => ({ layerId: feature.layer?.id ?? 'wm-point-hit', feature }));
      if (hits.length === 0) return;
      const [lng, lat] =
        hits[0]!.feature.geometry?.type === 'Point'
          ? [(hits[0]!.feature.geometry as GeoJSON.Point).coordinates[0]!, (hits[0]!.feature.geometry as GeoJSON.Point).coordinates[1]!]
          : [event.lngLat.lng, event.lngLat.lat];
      popup?.remove();
      popup = openMapPopupFromHits(
        map,
        { lng, lat },
        hits,
        buildWeatherPointPopup,
        { close: () => { popup?.remove(); popup = null; } },
      );
    });

    // Shaded areas open the same popup card. A pin on top of an area wins, so one tap opens one popup.
    const areaClick = (layer: string, build: (props: Record<string, string | null>, at: { lng: number; lat: number }) => MapPopupModel) => {
      on('click', layer, (event) => {
        const feature = event.features?.[0];
        if (!feature) return;
        if (map.queryRenderedFeatures(event.point, { layers: pointLayers }).length > 0) return;
        const at = { lng: event.lngLat.lng, lat: event.lngLat.lat };
        showModel(at, build((feature.properties ?? {}) as Record<string, string | null>, at));
      });
    };
    areaClick('wm-avalanche-fill', (props, at) =>
      weatherPopupModel({
        type: 'weather-avalanche',
        name: props.name ?? 'Avalanche zone',
        href: props.href ?? null,
        detail: null,
        source: props.source ?? null,
        ...at,
      }),
    );
    areaClick('wm-alerts-fill', (props, at) =>
      weatherAlertPopupModel({
        event: props.event ?? 'Alert',
        severity: props.severity ?? null,
        headline: props.headline ?? null,
        areaDesc: props.areaDesc ?? null,
        effective: props.effective ?? props.onset ?? null,
        expires: props.expires ?? props.ends ?? null,
        ...at,
      }),
    );
    areaClick('wm-zones-fill', (props, at) =>
      weatherPopupModel({
        type: 'weather-zone',
        name: props.zoneId ? `Forecast zone ${props.zoneId}` : 'Forecast zone',
        href: null,
        detail: null,
        source: 'NWS',
        ...at,
      }),
    );
    areaClick('wm-spc-fill', (props, at) =>
      weatherPopupModel({
        type: 'weather-spc',
        name: props.LABEL2 ?? props.LABEL ?? 'Storm outlook',
        href: null,
        detail: null,
        source: 'SPC',
        ...at,
      }),
    );
    areaClick(WSSI_FILL_LAYER_ID, (props, at) =>
      weatherPopupModel({
        type: 'weather-wssi',
        name: formatWssiImpactLabel(props.impact),
        href: null,
        detail: props.valid_time ?? null,
        source: 'NWS WPC',
        ...at,
      }),
    );
    for (const layer of [...pointLayers, 'wm-avalanche-fill', 'wm-alerts-fill', 'wm-zones-fill', 'wm-spc-fill', WSSI_FILL_LAYER_ID]) {
      on('mouseenter', layer, () => { map.getCanvas().style.cursor = 'pointer'; });
      on('mouseleave', layer, () => { map.getCanvas().style.cursor = ''; });
    }
  }

  const unmountWssi = mountWpcWssiLayers(map, before);

  return () => {
    for (const off of handlers) off();
    popup?.remove();
    unmountWssi();
    for (const id of LAYERS) if (map.getLayer(id)) map.removeLayer(id);
    for (const id of SOURCES) if (map.getSource(id)) map.removeSource(id);
    map.getCanvas().style.cursor = '';
  };
}

function formatWssiImpactLabel(raw: string | null | undefined): string {
  if (!raw) return 'Winter storm impact';
  const normalized = raw.replace(/_/g, ' ').toLowerCase();
  return normalized.replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Puts the objects and the shaded areas the legend has on into the sources. */
export function setWeatherData(
  map: MlMap,
  objects: MapObject[],
  enabled: ReadonlySet<MapLegendGroupId>,
  geoLayers: WeatherGeoLayers,
): void {
  const points = map.getSource('wm-points') as GeoJSONSource | undefined;
  if (points) points.setData({ type: 'FeatureCollection', features: featuresForObjects(objects, enabled) });
  const avy = map.getSource('wm-avalanche') as GeoJSONSource | undefined;
  if (avy) avy.setData(polygonCollection(objects, enabled, 'weather-avalanche'));
  const bindGeo = (sourceId: string, key: MapLegendGroupId) => {
    const source = map.getSource(sourceId) as GeoJSONSource | undefined;
    if (!source) return;
    source.setData(enabled.has(key) && geoLayers[key] ? geoLayers[key]! : { type: 'FeatureCollection', features: [] });
  };
  bindGeo('wm-alerts', 'alerts');
  bindGeo('wm-zones', 'forecast-zones');
  bindGeo('wm-spc', 'spc-outlook');
  if (enabled.has('winter-storm-impacts') && geoLayers['winter-storm-impacts']) {
    setWpcWssiGeoJson(map, geoLayers['winter-storm-impacts']!);
  } else {
    setWpcWssiGeoJson(map, { type: 'FeatureCollection', features: [] });
  }
}

/**
 * The one background picture. Radar is a loop of frames (one layer each, only the newest shows until the loop
 * plays); the rest are a single layer. Returns the function that removes it.
 */
export function mountWeatherBackground(map: MlMap, background: string | null): () => void {
  const spec = weatherRasterTiles(background);
  if (!spec) return () => {};
  const times = spec.tilesAtTime ? radarFrameTimes() : [null];
  const ids = times.map((_, i) => `${BACKGROUND_PREFIX}${i}`);
  times.forEach((time, i) => {
    map.addSource(ids[i], {
      type: 'raster',
      tiles: time && spec.tilesAtTime ? spec.tilesAtTime(time) : spec.tilesNow ? spec.tilesNow(Date.now()) : spec.tiles,
      tileSize: spec.tileSize,
      maxzoom: spec.maxzoom,
    });
    // Under the points and shaded areas, above the base map.
    map.addLayer(
      {
        id: ids[i],
        type: 'raster',
        source: ids[i],
        paint: { 'raster-opacity': i === ids.length - 1 ? spec.opacity : 0, 'raster-fade-duration': 0 },
      },
      map.getLayer('wm-point-hit') ? 'wm-point-hit' : exploreMemberOverlayBeforeId(map),
    );
  });
  return () => {
    for (const id of ids) {
      if (map.getLayer(id)) map.removeLayer(id);
      if (map.getSource(id)) map.removeSource(id);
    }
  };
}

/** Plays the radar loop (each frame in turn, then rest on the newest). Returns the function that stops it. */
export function playWeatherRadarLoop(map: MlMap, background: string | null, loop: boolean): () => void {
  const spec = weatherRasterTiles(background);
  if (!spec?.tilesAtTime) return () => {};
  const count = RADAR_LOOP.frames;
  const show = (frame: number) => {
    for (let i = 0; i < count; i += 1) {
      const id = `${BACKGROUND_PREFIX}${i}`;
      if (map.getLayer(id)) map.setPaintProperty(id, 'raster-opacity', i === frame ? spec.opacity : 0);
    }
  };
  if (!loop) {
    show(count - 1);
    return () => {};
  }
  let frame = 0;
  const timer = setInterval(() => {
    show(frame);
    frame = (frame + 1) % count;
  }, 600);
  return () => {
    clearInterval(timer);
    show(count - 1);
  };
}
