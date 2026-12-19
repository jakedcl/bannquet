'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { LngLatBounds, type Map as MlMap, type MapLayerMouseEvent } from 'maplibre-gl';
import { EmbeddedMapShell } from '@/components/map/EmbeddedMapShell';
import { EmbeddedMapChrome } from '@/components/map/EmbeddedMapChrome';
import { useDirectoryMapDetail } from '@/components/map/useDirectoryMapDetail';
import { MapUnavailableFallback } from '@/components/mountain-weather/MapUnavailableFallback';
import { UnifiedFilterBar } from '@/components/catalog/UnifiedFilterBar';
import { FRESHWATER_MAP_PIN_COLOR, freshwaterMapPins, freshwaterRowPopupModel, fishingSpotsGeoJson } from '@/lib/fishing/fishing-spots-directory-map';
import { hydrateWireRows } from '@/lib/fishing/freshwater-page-data';
import type { FreshwaterRow } from '@/lib/fishing/freshwater-rows';
import {
  FRESHWATER_STATE_FILTERS,
  freshwaterHref,
  type FreshwaterStateFilter,
  type FreshwaterTab,
} from '@/lib/fishing/freshwater-states';
import { useRouter } from 'next/navigation';
import { MAP_CENTER } from '@/lib/maps/map';
import { syncScenePointsLayer } from '@/lib/maps/map-scene/embed';

const SOURCE_ID = 'freshwater-directory';
const LAYER_ID = 'freshwater-directory-dots';

const TAB_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'rivers', label: 'Rivers' },
  { id: 'lakes', label: 'Lakes & ponds' },
  { id: 'stocking', label: 'Stocking' },
] as const;

function boardUrl(state: FreshwaterStateFilter, tab: FreshwaterTab) {
  const params = new URLSearchParams();
  if (state !== 'all') params.set('state', state);
  if (tab !== 'all') params.set('tab', tab);
  params.set('limit', '2000');
  const q = params.toString();
  return q ? `/api/fishing/freshwater-board?${q}` : '/api/fishing/freshwater-board';
}

function fitPins(map: MlMap, pins: ReturnType<typeof freshwaterMapPins>) {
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

export function FreshwaterDirectoryMap({ state, tab }: { state: FreshwaterStateFilter; tab: FreshwaterTab }) {
  const router = useRouter();
  const mapRef = useRef<MlMap | null>(null);
  const rowsByIdRef = useRef(new Map<string, FreshwaterRow>());
  const [mapInstance, setMapInstance] = useState<MlMap | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const mapDetail = useDirectoryMapDetail(mapInstance);
  const [mapFailed, setMapFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<FreshwaterRow[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let cancelled = false;
    void fetch(boardUrl(state, tab))
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json() as Promise<{ rows: Parameters<typeof hydrateWireRows>[0] }>;
      })
      .then((body) => {
        if (cancelled) return;
        setRows(hydrateWireRows(body.rows));
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [state, tab]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) => row.search.includes(needle) || row.name.toLowerCase().includes(needle));
  }, [rows, query]);

  const pins = useMemo(() => freshwaterMapPins(shown), [shown]);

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
      const catalogId = row.site ? `freshwater_spot:${row.site}` : null;
      void (async () => {
        let nearestGauge = null;
        if (row.lat != null && row.lon != null) {
          const params = new URLSearchParams({
            kind: 'river_gauge',
            lat: String(row.lat),
            lng: String(row.lon),
          });
          const res = await fetch(`/api/catalog/nearest?${params}`);
          if (res.ok) {
            const body = (await res.json()) as { match?: typeof nearestGauge };
            nearestGauge = body.match ?? null;
          }
        }
        mapDetail.openDetail(
          [freshwaterRowPopupModel(row, nearestGauge)],
          event.lngLat,
          catalogId ? { scope: 'catalog', id: catalogId } : null,
        );
      })();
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
        searchPlaceholder="Water or county"
        shown={pins.length}
        total={freshwaterMapPins(rows).length}
        countLabel={(shownCount, total) =>
          `${shownCount.toLocaleString('en-US')} ${shownCount === 1 ? 'pin' : 'pins'}${total != null && total !== shownCount ? ` of ${total.toLocaleString('en-US')}` : ''}`
        }
        groups={[
          {
            id: 'state',
            label: 'State',
            value: state,
            options: FRESHWATER_STATE_FILTERS.map((item) => ({ id: item.code, label: item.label })),
            onChange: (id) => router.push(freshwaterHref(id as FreshwaterStateFilter, tab, 'map')),
          },
          {
            id: 'tab',
            label: 'Water',
            value: tab,
            options: TAB_OPTIONS.map((item) => ({ id: item.id, label: item.label })),
            onChange: (id) => router.push(freshwaterHref(state, id as FreshwaterTab, 'map')),
          },
        ]}
      />
      <EmbeddedMapChrome
        detailOpen={mapDetail.open}
        payloads={mapDetail.payloads}
        onDetailBack={mapDetail.close}
        browse={(
          <div className="space-y-3 px-1 py-2 text-caption text-ink-2">
            <p>Spots with a known location from the freshwater board. Tap a pin for links.</p>
            <p className="flex items-center gap-2 text-[10px] text-ink">
              <span className="inline-block h-2.5 w-2.5 border border-black/20" style={{ background: FRESHWATER_MAP_PIN_COLOR }} />
              Freshwater access &amp; waters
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
      {status === 'error' ? <p className="text-sm font-bold">Freshwater spots did not load for the map.</p> : null}
      {status === 'ready' && pins.length === 0 ? (
        <p className="text-meta text-ink-2">{rows.length === 0 ? 'No geolocated spots for this filter.' : 'Nothing matches.'}</p>
      ) : null}
    </div>
  );
}