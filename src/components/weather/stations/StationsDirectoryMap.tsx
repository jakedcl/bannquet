'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { LngLatBounds, type Map as MlMap, type MapLayerMouseEvent } from 'maplibre-gl';
import { Card } from '@/components/hub/Card';
import { UnifiedFilterBar } from '@/components/catalog/UnifiedFilterBar';
import { useFilterUrl } from '@/components/catalog/useFilterUrl';
import { EmbeddedMapShell } from '@/components/map/EmbeddedMapShell';
import { EmbeddedMapChrome } from '@/components/map/EmbeddedMapChrome';
import { useDirectoryMapDetail } from '@/components/map/useDirectoryMapDetail';
import { MapUnavailableFallback } from '@/components/mountain-weather/MapUnavailableFallback';
import { MAP_CENTER } from '@/lib/maps/map';
import { syncScenePointsLayer } from '@/lib/maps/map-scene/embed';
import {
  stationsDirectoryGeoJson,
  stationsDirectoryPopupModel,
  type StationsDirectoryPin,
} from '@/lib/mountain-weather/stations-directory-map';
import type { StationsView } from '@/lib/mountain-weather/water-stations';

const SOURCE_ID = 'stations-directory';
const LAYER_ID = 'stations-directory-dots';

function fitPins(map: MlMap, pins: StationsDirectoryPin[]) {
  if (!pins.length) {
    map.jumpTo({ center: [MAP_CENTER.lng, MAP_CENTER.lat], zoom: 6 });
    return;
  }
  if (pins.length === 1) {
    const only = pins[0]!;
    map.jumpTo({ center: [only.lng, only.lat], zoom: 9 });
    return;
  }
  const coords = pins.map((p) => [p.lng, p.lat] as [number, number]);
  const bounds = coords.reduce((b, c) => b.extend(c), new LngLatBounds(coords[0], coords[0]));
  map.fitBounds(bounds, { padding: 48, maxZoom: 9, animate: false });
}

export function StationsDirectoryMap({
  view,
  pins,
  placeholder,
}: {
  view: StationsView;
  pins: StationsDirectoryPin[];
  placeholder: string;
}) {
  const filterUrl = useFilterUrl({
    keys: ['q', 'state'],
    preserve: ['kind', 'display'],
    defaults: { state: 'all' },
  });
  const query = filterUrl.q;
  const state = filterUrl.picked.state ?? 'all';

  const mapRef = useRef<MlMap | null>(null);
  const pinsByIdRef = useRef(new Map<string, StationsDirectoryPin>());
  const [mapInstance, setMapInstance] = useState<MlMap | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const mapDetail = useDirectoryMapDetail(mapInstance);

  const stateOptions = useMemo(() => {
    const found = new Set(pins.map((pin) => pin.state?.toUpperCase()).filter(Boolean));
    return [
      { id: 'all', label: 'All states' },
      ...['MA', 'ME', 'NH', 'NJ', 'NY', 'VT'].filter((code) => found.has(code)).map((code) => ({ id: code, label: code })),
    ];
  }, [pins]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return pins.filter((pin) => {
      if (needle && !pin.name.toLowerCase().includes(needle) && !pin.subtitle.toLowerCase().includes(needle)) {
        return false;
      }
      if (state !== 'all' && pin.state?.toUpperCase() !== state) return false;
      return true;
    });
  }, [pins, query, state]);

  useEffect(() => {
    pinsByIdRef.current = new Map(shown.map((pin) => [pin.rowId, pin]));
    const map = mapRef.current;
    if (!map || !mapReady) return;
    syncScenePointsLayer(map, SOURCE_ID, LAYER_ID, stationsDirectoryGeoJson(shown));
    fitPins(map, shown);
  }, [shown, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const onClick = (event: MapLayerMouseEvent) => {
      const feature = event.features?.[0];
      if (!feature?.properties) return;
      const pin = pinsByIdRef.current.get(String(feature.properties.rowId ?? ''));
      if (!pin) return;
      mapDetail.openDetail([stationsDirectoryPopupModel(pin, view)], event.lngLat, null);
    };
    const onEnter = () => {
      map.getCanvas().style.cursor = 'pointer';
    };
    const onLeave = () => {
      map.getCanvas().style.cursor = '';
    };
    map.on('click', LAYER_ID, onClick);
    map.on('mouseenter', LAYER_ID, onEnter);
    map.on('mouseleave', LAYER_ID, onLeave);
    return () => {
      map.off('click', LAYER_ID, onClick);
      map.off('mouseenter', LAYER_ID, onEnter);
      map.off('mouseleave', LAYER_ID, onLeave);
    };
  }, [mapDetail, mapReady, view]);

  if (mapFailed) {
    return <MapUnavailableFallback pins={[]} />;
  }

  return (
    <Card title="Map">
      <UnifiedFilterBar
        query={query}
        onQueryChange={filterUrl.setQuery}
        searchPlaceholder={placeholder}
        shown={shown.length}
        total={pins.length}
        countLabel={(shownCount, total) =>
          `${shownCount.toLocaleString('en-US')} ${shownCount === 1 ? 'pin' : 'pins'}${total != null && total !== shownCount ? ` of ${total.toLocaleString('en-US')}` : ''}`
        }
        groups={
          stateOptions.length > 2
            ? [
                {
                  id: 'state',
                  label: 'State',
                  value: state,
                  options: stateOptions,
                  onChange: (id) => filterUrl.setFacet('state', id),
                },
              ]
            : []
        }
      />
      <div className="relative mt-3 h-80 min-h-72 md:h-[28rem]">
        <EmbeddedMapChrome
          detailOpen={mapDetail.open}
          payloads={mapDetail.payloads}
          onDetailBack={mapDetail.close}
          browse={(
            <p className="px-1 py-2 text-caption text-ink-2">Tap a pin for its station or camera page.</p>
          )}
          map={(
            <EmbeddedMapShell
              className="h-full w-full"
              center={MAP_CENTER}
              zoom={6}
              onMapLoad={(map) => {
                mapRef.current = map;
                setMapInstance(map);
                map.on('error', (event) => {
                  const msg = event.error?.message ?? String(event.error ?? '');
                  if (/webgl|gpu|context/i.test(msg)) setMapFailed(true);
                });
                setMapReady(true);
              }}
            />
          )}
        />
      </div>
    </Card>
  );
}