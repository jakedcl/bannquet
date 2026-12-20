'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { GeoJSONSource, Map as MlMap, Popup } from 'maplibre-gl';
import { EmbeddedMapShell } from '@/components/map/EmbeddedMapShell';
import { openMapPopup } from '@/components/map/mount-popup';
import { MapUnavailableFallback } from '@/components/mountain-weather/MapUnavailableFallback';
import { nwsAlertPopupModel } from '@/lib/mountain-weather/nws-alert-popup';
import { MAP_CENTER } from '@/lib/maps/map';
import type { NwsAlertsBundle } from '@/lib/mountain-weather/map-types';
import { canUseWebGl2 } from '@/lib/maps/map-webgl';

const ALERTS_SOURCE = 'nws-alerts';
const ALERTS_FILL = 'nws-alerts-fill';

export function AlertsDirectoryMap({ alertMap, className }: { alertMap: NwsAlertsBundle; className?: string }) {
  const mapRef = useRef<MlMap | null>(null);
  const popupRef = useRef<Popup | null>(null);
  const bundleRef = useRef(alertMap);
  const handlersBoundRef = useRef(false);
  const [mapFailed, setMapFailed] = useState(!canUseWebGl2());

  const syncAlerts = useCallback((map: MlMap) => {
    const data = bundleRef.current;
    if (map.getLayer(ALERTS_FILL)) map.removeLayer(ALERTS_FILL);
    if (map.getLayer('nws-alerts-line')) map.removeLayer('nws-alerts-line');
    if (map.getSource(ALERTS_SOURCE)) map.removeSource(ALERTS_SOURCE);
    if (!data.mapGeoJson.features.length) return;
    map.addSource(ALERTS_SOURCE, { type: 'geojson', data: data.mapGeoJson });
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
  }, []);

  const onStyleReady = useCallback(
    (map: MlMap) => {
      mapRef.current = map;
      bundleRef.current = alertMap;
      syncAlerts(map);
      if (handlersBoundRef.current) return;
      handlersBoundRef.current = true;
      map.on('click', ALERTS_FILL, (event) => {
        const feature = event.features?.[0];
        if (!feature?.properties) return;
        const props = feature.properties as { event?: string; validLabel?: string; headline?: string };
        popupRef.current?.remove();
        popupRef.current = openMapPopup(map, event.lngLat, nwsAlertPopupModel(props));
      });
      map.on('mouseenter', ALERTS_FILL, () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', ALERTS_FILL, () => {
        map.getCanvas().style.cursor = '';
      });
    },
    [alertMap, syncAlerts],
  );

  useEffect(() => {
    bundleRef.current = alertMap;
    const map = mapRef.current;
    if (!map) return;
    const source = map.getSource(ALERTS_SOURCE) as GeoJSONSource | undefined;
    if (source) source.setData(alertMap.mapGeoJson);
    else syncAlerts(map);
  }, [alertMap, syncAlerts]);

  if (mapFailed) return <MapUnavailableFallback className={className} />;

  return (
    <div className={className}>
      <EmbeddedMapShell
        className="h-full w-full"
        center={MAP_CENTER}
        zoom={5.2}
        onStyleReady={onStyleReady}
        onFailed={() => setMapFailed(true)}
        failedFallback={null}
      />
    </div>
  );
}