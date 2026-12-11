'use client';

import { useEffect, useRef, useState } from 'react';
import { canUseWebGl2 } from '@/lib/maps/map-webgl';
import { openMapPopup } from '@/components/map/mount-popup';
import { weatherAlertPopupModel, weatherPopupModel } from '@/lib/maps/objects/weather-popup';
import type { MapPopupModel } from '@/lib/maps/popup-model';
import { RADAR_LOOP, radarFrameTimes, weatherRasterTiles } from '@/lib/maps/weather-raster-tiles';
import {
  MAP_CENTER,
  NEUTRAL_PIN_COLOR,
  NORTHEAST_VIEW_BOUNDS,
  OPENFREEMAP_STYLE_URL,
  ESRI_WORLD_IMAGERY_TILES,
  TERRAIN_ATTRIBUTION,
  type BasemapId,
} from '@/lib/maps/map';
import { jumpToMapView } from '@/lib/maps/map-view';
import {
  WEATHER_MAP_AVALANCHE_FILL,
  WEATHER_MAP_AVALANCHE_LINE,
  WEATHER_MAP_OVERLAY_FILLS,
  WEATHER_MAP_PIN_COLORS,
  WEATHER_MAP_STROKE_CLUSTER,
  WEATHER_MAP_STROKE_LIGHT,
} from '@/lib/maps/objects/weather-map-paint';
import { hybridBasemapWithoutLabels, topoRasterOnlyStyle, usgsRasterOnlyStyle } from '@/lib/maps/map-style';
import { scheduleCompactAttributionCollapse } from '@/lib/maps/overlay-layout';
import { hasMapLocation, pointFromGeometry } from '@/lib/maps/objects/location';
import { objectMatchesWeatherLegend } from '@/lib/maps/objects/weather-legend';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import type { MapObject } from '@/lib/maps/objects/types';
import {
  LngLatBounds,
  Map as MlMap,
  Popup,
  setWorkerUrl,
  type GeoJSONSource,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { StyleSpecification } from 'maplibre-gl';

setWorkerUrl('/maplibre-gl-worker.mjs');

const WEATHER_DEM = 'weather-dem';
const BACKGROUND_PREFIX = 'wm-background-';
const TILT_PITCH = 58;
const SKY = {
  'sky-color': '#8fb8e8',
  'horizon-color': '#dbe9f6',
  'fog-color': '#e8eef4',
  'sky-horizon-blend': 0.6,
  'horizon-fog-blend': 0.7,
  'fog-ground-blend': 0.2,
} as const;

function applyWeatherTerrain(map: MlMap, on: boolean, ease: boolean) {
  if (on) {
    if (!map.getSource(WEATHER_DEM)) {
      map.addSource(WEATHER_DEM, {
        type: 'raster-dem',
        tiles: [`${window.location.origin}/api/terrain/{z}/{x}/{y}`],
        encoding: 'terrarium',
        tileSize: 256,
        maxzoom: 13,
        attribution: TERRAIN_ATTRIBUTION,
      });
    }
    map.setTerrain({ source: WEATHER_DEM, exaggeration: 1.05 });
    map.setSky(SKY);
    if (ease) map.easeTo({ pitch: TILT_PITCH, duration: 900 });
    return;
  }
  if (!ease) {
    map.setTerrain(null);
    return;
  }
  map.easeTo({ pitch: 0, bearing: 0, duration: 700 });
  map.once('moveend', () => map.setTerrain(null));
}

const CLUSTER_MAX_ZOOM = 12;
const CLUSTER_RADIUS = 40;

type GeoLayers = Partial<Record<MapLegendGroupId, GeoJSON.FeatureCollection>>;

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
        detail: object.status ?? '',
        source: object.source,
        color: WEATHER_MAP_PIN_COLORS[object.type] ?? NEUTRAL_PIN_COLOR,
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

function initialMapStyle(basemap: BasemapId): StyleSpecification | string {
  if (basemap === 'hybrid') return hybridBasemapWithoutLabels() as unknown as StyleSpecification;
  if (basemap === 'topo') return topoRasterOnlyStyle() as unknown as StyleSpecification;
  if (basemap === 'satellite') return usgsRasterOnlyStyle(ESRI_WORLD_IMAGERY_TILES) as unknown as StyleSpecification;
  return OPENFREEMAP_STYLE_URL;
}

export function WeatherMapCanvas({
  objects,
  enabled,
  geoLayers,
  basemap,
  focus,
  initialView = null,
  threeD,
  background = null,
  loop = true,
  onMapError,
  onMap,
}: {
  objects: MapObject[];
  enabled: ReadonlySet<MapLegendGroupId>;
  geoLayers: GeoLayers;
  basemap: BasemapId;
  /** `seq` changes on every request so picking the same result again flies there again. */
  focus: { key: string; seq: number } | null;
  /** Deep-link camera from `?lat=&lng=&zoom=`. */
  initialView?: { lng: number; lat: number; zoom: number } | null;
  threeD: boolean;
  /** The one background picture (radar, satellite, lightning, rain, snow depth), or null. Others are not drawn here. */
  background?: string | null;
  /** Radar only: play the last hour as a loop. */
  loop?: boolean;
  onMapError: () => void;
  /** The live map (or null while it is rebuilt), for the zoom buttons. */
  onMap?: (map: MlMap | null) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MlMap | null>(null);
  const popupRef = useRef<Popup | null>(null);
  const initialViewRef = useRef(initialView);
  useEffect(() => {
    initialViewRef.current = initialView;
  }, [initialView]);
  // The parent passes an inline callback; keep it out of the effect deps so a parent
  // re-render never tears down and rebuilds the map.
  const onMapErrorRef = useRef(onMapError);
  const onMapRef = useRef(onMap);
  useEffect(() => {
    onMapErrorRef.current = onMapError;
    onMapRef.current = onMap;
  });
  // Set once the style has loaded and the data sources/layers exist.
  const [readyMap, setReadyMap] = useState<MlMap | null>(null);

  useEffect(() => {
    if (!canUseWebGl2()) {
      onMapErrorRef.current();
      return;
    }
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    let map: MlMap;
    try {
      const start = initialViewRef.current;
      map = new MlMap({
        container,
        style: initialMapStyle(basemap),
        center: start ? [start.lng, start.lat] : [MAP_CENTER.lng, MAP_CENTER.lat],
        zoom: start ? start.zoom : 6,
        maxBounds: NORTHEAST_VIEW_BOUNDS,
      });
    } catch {
      onMapErrorRef.current();
      return;
    }
    mapRef.current = map;
    onMapRef.current?.(map);
    let cancelAttribCollapse = () => {};
    map.on('error', (event) => {
      const msg = event.error?.message ?? String(event.error ?? '');
      if (/webgl|gpu|context/i.test(msg)) onMapErrorRef.current();
    });

    map.on('load', () => {
      map.addSource('wm-points', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
        cluster: true,
        clusterRadius: CLUSTER_RADIUS,
        clusterMaxZoom: CLUSTER_MAX_ZOOM,
      });
      map.addLayer({
        id: 'wm-cluster',
        type: 'circle',
        source: 'wm-points',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': NEUTRAL_PIN_COLOR,
          'circle-radius': ['step', ['get', 'point_count'], 14, 25, 18, 80, 22],
          'circle-stroke-width': 1,
          'circle-stroke-color': WEATHER_MAP_STROKE_CLUSTER,
        },
      });
      map.addLayer({
        id: 'wm-point',
        type: 'circle',
        source: 'wm-points',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': ['get', 'color'],
          'circle-radius': 6,
          'circle-stroke-width': 1,
          'circle-stroke-color': WEATHER_MAP_STROKE_LIGHT,
        },
      });
      map.addSource('wm-avalanche', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'wm-avalanche-fill',
        type: 'fill',
        source: 'wm-avalanche',
        paint: { 'fill-color': WEATHER_MAP_AVALANCHE_FILL, 'fill-opacity': 0.2 },
      });
      map.addLayer({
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
        map.addLayer({
          id: `${id}-fill`,
          type: 'fill',
          source: id,
          paint: { 'fill-color': color, 'fill-opacity': 0.25 },
        });
        map.addLayer({
          id: `${id}-line`,
          type: 'line',
          source: id,
          paint: { 'line-color': color, 'line-width': 1.5 },
        });
      }

      const showModel = (lngLat: { lng: number; lat: number }, model: MapPopupModel) => {
        popupRef.current?.remove();
        popupRef.current = openMapPopup(map, lngLat, model);
      };

      map.on('click', 'wm-point', (event) => {
        const feature = event.features?.[0];
        if (!feature) return;
        const props = feature.properties as Record<string, string>;
        const [lng, lat] = (feature.geometry as GeoJSON.Point).coordinates;
        showModel(
          { lng, lat },
          weatherPopupModel({
            type: props.type ?? '',
            name: props.name ?? 'Details',
            href: props.href ?? null,
            detail: props.detail || null,
            source: props.source || null,
            lat,
            lng,
          }),
        );
      });

      // Shaded areas open the same popup card. A pin on top of an area wins, so one tap opens one popup.
      const areaClick = (layer: string, build: (props: Record<string, string | null>, at: { lng: number; lat: number }) => MapPopupModel) => {
        map.on('click', layer, (event) => {
          const feature = event.features?.[0];
          if (!feature) return;
          if (map.queryRenderedFeatures(event.point, { layers: ['wm-point', 'wm-cluster'] }).length > 0) return;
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
      for (const layer of ['wm-point', 'wm-cluster', 'wm-avalanche-fill', 'wm-alerts-fill', 'wm-zones-fill', 'wm-spc-fill']) {
        map.on('mouseenter', layer, () => { map.getCanvas().style.cursor = 'pointer'; });
        map.on('mouseleave', layer, () => { map.getCanvas().style.cursor = ''; });
      }
      map.on('click', 'wm-cluster', (event) => {
        const feature = event.features?.[0];
        const clusterId = feature?.properties?.cluster_id;
        const source = map.getSource('wm-points') as GeoJSONSource | undefined;
        if (!source || clusterId == null) return;
        void source.getClusterExpansionZoom(Number(clusterId)).then((zoom) => {
          const coords = (feature!.geometry as GeoJSON.Point).coordinates as [number, number];
          map.easeTo({ center: coords, zoom });
        });
      });
      const view = initialViewRef.current;
      if (view) {
        jumpToMapView(map, view);
      } else {
        map.fitBounds(
          new LngLatBounds([NORTHEAST_VIEW_BOUNDS[0], NORTHEAST_VIEW_BOUNDS[1]], [NORTHEAST_VIEW_BOUNDS[2], NORTHEAST_VIEW_BOUNDS[3]]),
          { padding: 24, animate: false },
        );
      }
      setReadyMap(map);
      cancelAttribCollapse();
      cancelAttribCollapse = scheduleCompactAttributionCollapse(container);
    });

    return () => {
      cancelAttribCollapse();
      popupRef.current?.remove();
      map.remove();
      mapRef.current = null;
      onMapRef.current?.(null);
      setReadyMap(null);
    };
    // threeD is applied in a separate effect after the map exists.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- basemap remount only
  }, [basemap]);

  useEffect(() => {
    const map = readyMap;
    if (!map || !initialView) return;
    jumpToMapView(map, initialView);
  }, [readyMap, initialView]);

  useEffect(() => {
    const map = readyMap;
    if (!map) return;
    const points = map.getSource('wm-points') as GeoJSONSource | undefined;
    if (points) {
      points.setData({ type: 'FeatureCollection', features: featuresForObjects(objects, enabled) });
    }
    const avy = map.getSource('wm-avalanche') as GeoJSONSource | undefined;
    if (avy) avy.setData(polygonCollection(objects, enabled, 'weather-avalanche'));
    const bindGeo = (sourceId: string, key: MapLegendGroupId) => {
      const source = map.getSource(sourceId) as GeoJSONSource | undefined;
      if (!source) return;
      source.setData(
        enabled.has(key) && geoLayers[key]
          ? geoLayers[key]!
          : { type: 'FeatureCollection', features: [] },
      );
    };
    bindGeo('wm-alerts', 'alerts');
    bindGeo('wm-zones', 'forecast-zones');
    bindGeo('wm-spc', 'spc-outlook');
  }, [readyMap, objects, enabled, geoLayers]);

  // Background picture. Radar is a loop of frames (one layer each, only one visible); the rest are a single layer.
  useEffect(() => {
    const map = readyMap;
    if (!map) return;
    const spec = weatherRasterTiles(background);
    if (!spec) return;
    const times = spec.tilesAtTime ? radarFrameTimes() : [null];
    const ids = times.map((_, i) => `${BACKGROUND_PREFIX}${i}`);
    times.forEach((time, i) => {
      map.addSource(ids[i], {
        type: 'raster',
        tiles: time && spec.tilesAtTime ? spec.tilesAtTime(time) : spec.tilesNow ? spec.tilesNow(Date.now()) : spec.tiles,
        tileSize: spec.tileSize,
        maxzoom: spec.maxzoom,
        attribution: i === 0 ? spec.attribution : undefined,
      });
      // Under the points and shaded areas, above the base map. Only the newest frame shows until the loop plays.
      map.addLayer(
        {
          id: ids[i],
          type: 'raster',
          source: ids[i],
          paint: { 'raster-opacity': i === ids.length - 1 ? spec.opacity : 0, 'raster-fade-duration': 0 },
        },
        'wm-cluster',
      );
    });
    return () => {
      for (const id of ids) {
        if (map.getLayer(id)) map.removeLayer(id);
        if (map.getSource(id)) map.removeSource(id);
      }
    };
  }, [readyMap, background]);

  // Play the radar loop: show each frame in turn, then rest on the newest. Paused shows the newest only.
  useEffect(() => {
    const map = readyMap;
    const spec = weatherRasterTiles(background);
    if (!map || !spec?.tilesAtTime) return;
    const count = RADAR_LOOP.frames;
    const show = (frame: number) => {
      for (let i = 0; i < count; i += 1) {
        const id = `${BACKGROUND_PREFIX}${i}`;
        if (map.getLayer(id)) map.setPaintProperty(id, 'raster-opacity', i === frame ? spec.opacity : 0);
      }
    };
    if (!loop) {
      show(count - 1);
      return;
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
  }, [readyMap, background, loop]);

  useEffect(() => {
    if (!focus) return;
    const object = objects.find((o) => `${o.type}:${o.id}` === focus.key);
    const map = readyMap;
    if (!object || !map) return;
    const pt = pointFromGeometry(object.geometry);
    if (!pt) return;
    map.easeTo({ center: [pt.lng, pt.lat], zoom: Math.max(map.getZoom(), 10) });
    // Fly on a new request or when the map becomes ready; not when `objects` merely grows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, readyMap]);

  useEffect(() => {
    if (!readyMap) return;
    applyWeatherTerrain(readyMap, threeD, true);
  }, [readyMap, threeD]);

  return <div ref={containerRef} className="h-full w-full" />;
}