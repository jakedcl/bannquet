'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { LngLatBounds, type GeoJSONSource, type Map as MlMap, type Popup } from 'maplibre-gl';
import { EmbeddedMapShell } from '@/components/map/EmbeddedMapShell';
import { openMapPopup } from '@/components/map/mount-popup';
import { MapUnavailableFallback } from '@/components/mountain-weather/MapUnavailableFallback';
import { placeMapPinPopupModel } from '@/lib/mountain-weather/place-map-pin-popup';
import { nwsAlertPopupModel } from '@/lib/mountain-weather/nws-alert-popup';
import { MAP_CENTER } from '@/lib/maps/map';
import { MAP_PIN_DOT_SIZE_AT_FULL_ZOOM, MAP_PIN_HALO_COLOR } from '@/lib/maps/map-pin-style';
import { WEATHER_MAP_PIN_COLORS } from '@/lib/maps/objects/weather-map-paint';
import type { NwsAlertsBundle, PlaceMapPin } from '@/lib/mountain-weather/map-types';
import { canUseWebGl2 } from '@/lib/maps/map-webgl';

const ALERTS_SOURCE = 'nws-alerts';
const ALERTS_FILL = 'nws-alerts-fill';
const PLACES_SOURCE = 'mw-places';
const PLACES_LAYER = 'mw-places-point';

type Props = {
  pins: PlaceMapPin[];
  alertMap?: NwsAlertsBundle | null;
  focus?: { lat: number; lng: number; zoom?: number } | null;
  className?: string;
};

function syncAlerts(map: MlMap, alertMap: NwsAlertsBundle | null | undefined) {
  if (map.getLayer(ALERTS_FILL)) map.removeLayer(ALERTS_FILL);
  if (map.getLayer('nws-alerts-line')) map.removeLayer('nws-alerts-line');
  if (map.getSource(ALERTS_SOURCE)) map.removeSource(ALERTS_SOURCE);
  if (!alertMap?.mapGeoJson.features.length) return;
  map.addSource(ALERTS_SOURCE, { type: 'geojson', data: alertMap.mapGeoJson });
  map.addLayer({
    id: ALERTS_FILL,
    type: 'fill',
    source: ALERTS_SOURCE,
    paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.35 },
  });
  map.addLayer({
    id: 'nws-alerts-line',
    type: 'line',
    source: ALERTS_SOURCE,
    paint: { 'line-color': ['get', 'color'], 'line-width': 2 },
  });
}

function syncPlaces(map: MlMap, pins: PlaceMapPin[]) {
  const placesGeo: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: pins.map((pin) => ({
      type: 'Feature',
      properties: { ...pin, placeId: pin.placeId },
      geometry: { type: 'Point', coordinates: [pin.lng, pin.lat] },
    })),
  };
  const source = map.getSource(PLACES_SOURCE) as GeoJSONSource | undefined;
  if (source) {
    source.setData(placesGeo);
    return;
  }
  map.addSource(PLACES_SOURCE, { type: 'geojson', data: placesGeo });
  map.addLayer({
    id: PLACES_LAYER,
    type: 'circle',
    source: PLACES_SOURCE,
    paint: {
      'circle-color': WEATHER_MAP_PIN_COLORS['weather-place'],
      'circle-radius': MAP_PIN_DOT_SIZE_AT_FULL_ZOOM,
      'circle-stroke-width': 1.25,
      'circle-stroke-color': MAP_PIN_HALO_COLOR,
    },
  });
}

function fitView(map: MlMap, pins: PlaceMapPin[], focus: Props['focus']) {
  if (focus) {
    map.jumpTo({ center: [focus.lng, focus.lat], zoom: focus.zoom ?? 9 });
    return;
  }
  if (!pins.length) return;
  if (pins.length === 1) {
    const p = pins[0]!;
    map.jumpTo({ center: [p.lng, p.lat], zoom: 8 });
    return;
  }
  const coords = pins.map((p) => [p.lng, p.lat] as [number, number]);
  const bounds = coords.reduce((b, c) => b.extend(c), new LngLatBounds(coords[0], coords[0]));
  map.fitBounds(bounds, { padding: 32, maxZoom: 8, animate: false });
}

export function MountainWeatherPlacesMap({ pins, alertMap, focus, className }: Props) {
  const mapRef = useRef<MlMap | null>(null);
  const placePopupRef = useRef<Popup | null>(null);
  const alertPopupRef = useRef<Popup | null>(null);
  const pinsRef = useRef(pins);
  const alertRef = useRef(alertMap);
  const focusRef = useRef(focus);
  const handlersBoundRef = useRef(false);
  const [mapFailed, setMapFailed] = useState(!canUseWebGl2());

  useEffect(() => {
    pinsRef.current = pins;
    alertRef.current = alertMap;
    focusRef.current = focus;
    const map = mapRef.current;
    if (!map) return;
    syncAlerts(map, alertMap);
    syncPlaces(map, pins);
    fitView(map, pins, focus);
  }, [pins, alertMap, focus]);

  const bindHandlers = useCallback((map: MlMap) => {
    if (handlersBoundRef.current) return;
    handlersBoundRef.current = true;

    map.on('click', ALERTS_FILL, (event) => {
      const feature = event.features?.[0];
      if (!feature) return;
      const props = feature.properties as { event?: string; validLabel?: string; headline?: string };
      alertPopupRef.current?.remove();
      alertPopupRef.current = openMapPopup(map, event.lngLat, nwsAlertPopupModel(props));
    });
    map.on('mouseenter', ALERTS_FILL, () => {
      map.getCanvas().style.cursor = 'pointer';
    });
    map.on('mouseleave', ALERTS_FILL, () => {
      map.getCanvas().style.cursor = '';
    });

    map.on('click', PLACES_LAYER, (event) => {
      const feature = event.features?.[0];
      if (!feature) return;
      const props = feature.properties as PlaceMapPin & { placeId: string };
      placePopupRef.current?.remove();
      placePopupRef.current = openMapPopup(map, event.lngLat, placeMapPinPopupModel(props));
    });
    map.on('mouseenter', PLACES_LAYER, () => {
      map.getCanvas().style.cursor = 'pointer';
    });
    map.on('mouseleave', PLACES_LAYER, () => {
      map.getCanvas().style.cursor = '';
    });
  }, []);

  const onStyleReady = useCallback(
    (map: MlMap) => {
      mapRef.current = map;
      if (!handlersBoundRef.current) {
        bindHandlers(map);
        handlersBoundRef.current = true;
      }
      syncAlerts(map, alertRef.current);
      syncPlaces(map, pinsRef.current);
      fitView(map, pinsRef.current, focusRef.current);
    },
    [bindHandlers],
  );

  if (mapFailed) {
    return <MapUnavailableFallback pins={pins} className={className} />;
  }

  return (
    <div className={className}>
      <p className="mb-2 text-xs text-ink-2">
        {alertMap ? 'Shaded areas are active NWS alerts. ' : ''}
        Tap a pin for {alertMap ? 'its forecast' : 'current conditions'}.
      </p>
      {alertMap?.legend.length ? (
        <ul className="mb-2 flex flex-wrap gap-2 text-[10px]">
          {alertMap.legend.map((row) => (
            <li key={row.event} className="flex items-center gap-1 border border-hairline bg-white px-1.5 py-0.5">
              <span className="inline-block h-2.5 w-2.5 border border-black/20" style={{ background: row.color }} />
              {row.event}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="h-[min(60vh,28rem)] w-full border border-hairline">
        <EmbeddedMapShell
          className="h-full w-full"
          center={MAP_CENTER}
          zoom={6}
          onStyleReady={onStyleReady}
          onFailed={() => setMapFailed(true)}
          failedFallback={null}
        />
      </div>
    </div>
  );
}