'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { LngLatBounds, type Map as MlMap, type MapLayerMouseEvent } from 'maplibre-gl';
import { EmbeddedMapShell } from '@/components/map/EmbeddedMapShell';
import { EmbeddedMapChrome } from '@/components/map/EmbeddedMapChrome';
import { useDirectoryMapDetail } from '@/components/map/useDirectoryMapDetail';
import { MapUnavailableFallback } from '@/components/mountain-weather/MapUnavailableFallback';
import { UnifiedFilterBar } from '@/components/catalog/UnifiedFilterBar';
import {
  fishingSpotsGeoJson,
  saltwaterMapPins,
  saltwaterRowPopupModel,
  SALTWATER_MAP_PIN_COLOR,
} from '@/lib/fishing/fishing-spots-directory-map';
import { hydrateSaltwaterWireRows } from '@/lib/fishing/saltwater-board-query';
import { SALTWATER_STATE_FILTERS, saltwaterHref, type SaltwaterRow, type SaltwaterStateFilter } from '@/lib/fishing/saltwater-rows';
import { useRouter } from 'next/navigation';
import { MAP_CENTER } from '@/lib/maps/map';
import { syncScenePointsLayer } from '@/lib/maps/map-scene/embed';

const SOURCE_ID = 'saltwater-directory';
const LAYER_ID = 'saltwater-directory-dots';

function fitPins(map: MlMap, pins: ReturnType<typeof saltwaterMapPins>) {
  if (!pins.length) {
    map.jumpTo({ center: [-71.5, 42.5], zoom: 6 });
    return;
  }
  if (pins.length === 1) {
    const only = pins[0]!;
    map.jumpTo({ center: [only.lng, only.lat], zoom: 10 });
    return;
  }
  const coords = pins.map((p) => [p.lng, p.lat] as [number, number]);
  const bounds = coords.reduce((b, c) => b.extend(c), new LngLatBounds(coords[0], coords[0]));
  map.fitBounds(bounds, { padding: 48, maxZoom: 9, animate: false });
}

export function SaltwaterDirectoryMap({ state }: { state: SaltwaterStateFilter }) {
  const router = useRouter();
  const mapRef = useRef<MlMap | null>(null);
  const rowsByIdRef = useRef(new Map<string, SaltwaterRow>());
  const [mapInstance, setMapInstance] = useState<MlMap | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const mapDetail = useDirectoryMapDetail(mapInstance);
  const [mapFailed, setMapFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<SaltwaterRow[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (state !== 'all') params.set('state', state);
    void fetch(`/api/fishing/saltwater-places?${params.toString()}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json() as Promise<{ rows: Parameters<typeof hydrateSaltwaterWireRows>[0] }>;
      })
      .then((body) => {
        if (cancelled) return;
        setRows(hydrateSaltwaterWireRows(body.rows));
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [state]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) => row.search.includes(needle));
  }, [rows, query]);

  const pins = useMemo(() => saltwaterMapPins(shown), [shown]);

  useEffect(() => {
    rowsByIdRef.current = new Map(shown.map((row) => [row.id, row]));
    const map = mapRef.current;
    if (!map || !mapReady) return;
    syncScenePointsLayer(map, SOURCE_ID, LAYER_ID, fishingSpotsGeoJson(pins));
    fitPins(map, pins);
  }, [pins, shown, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const onClick = (event: MapLayerMouseEvent) => {
      const feature = event.features?.[0];
      if (!feature?.properties) return;
      const row = rowsByIdRef.current.get(String(feature.properties.rowId ?? ''));
      if (!row) return;
      mapDetail.openDetail(
        [saltwaterRowPopupModel(row)],
        event.lngLat,
        { scope: 'catalog', id: `saltwater_spot:${row.id}` },
      );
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
  }, [mapDetail, mapReady]);

  if (mapFailed) return <MapUnavailableFallback pins={[]} />;

  return (
    <div className="table-stack">
      <UnifiedFilterBar
        query={query}
        onQueryChange={setQuery}
        searchPlaceholder="Spot or town"
        shown={pins.length}
        total={saltwaterMapPins(rows).length}
        countLabel={(shownCount, total) =>
          `${shownCount.toLocaleString('en-US')} ${shownCount === 1 ? 'spot' : 'spots'}${total != null && total !== shownCount ? ` of ${total.toLocaleString('en-US')}` : ''}`
        }
        groups={[
          {
            id: 'state',
            label: 'State',
            value: state,
            options: SALTWATER_STATE_FILTERS.map((item) => ({ id: item.code, label: item.label })),
            onChange: (id) => router.push(saltwaterHref(id as SaltwaterStateFilter, 'map')),
          },
        ]}
      />
      <EmbeddedMapChrome
        detailOpen={mapDetail.open}
        payloads={mapDetail.payloads}
        onDetailBack={mapDetail.close}
        browse={(
          <div className="space-y-3 px-1 py-2 text-caption text-ink-2">
            <p>Coastal fishing spots from the saltwater board. Tap a pin for its page and nearest tide station.</p>
            <p className="flex items-center gap-2 text-[10px] text-ink">
              <span className="inline-block h-2.5 w-2.5 border border-black/20" style={{ background: SALTWATER_MAP_PIN_COLOR }} />
              Saltwater access
            </p>
          </div>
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
      {status === 'loading' ? <p className="text-meta text-ink-2">Loading spots for the map…</p> : null}
      {status === 'error' ? <p className="text-sm font-bold">Saltwater spots did not load for the map.</p> : null}
      {status === 'ready' && pins.length === 0 ? <p className="text-meta text-ink-2">Nothing matches.</p> : null}
    </div>
  );
}