'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { LngLatBounds, type Map as MlMap, type MapLayerMouseEvent } from 'maplibre-gl';
import { UnifiedFilterBar } from '@/components/catalog/UnifiedFilterBar';
import { useFilterUrl } from '@/components/catalog/useFilterUrl';
import { EmbeddedMapShell } from '@/components/map/EmbeddedMapShell';
import { EmbeddedMapChrome } from '@/components/map/EmbeddedMapChrome';
import { useDirectoryMapDetail } from '@/components/map/useDirectoryMapDetail';
import { MapUnavailableFallback } from '@/components/mountain-weather/MapUnavailableFallback';
import { MAP_CENTER } from '@/lib/maps/map';
import { syncScenePointsLayer } from '@/lib/maps/map-scene/embed';
import type { PoiBrowseRow } from '@/lib/poi-browse-data';
import {
  POI_KIND_PIN_COLORS,
  POI_KIND_MAP_LABELS,
  poiDirectoryGeoJson,
  poiBrowseRowPopupModel,
  poiDirectoryMapPins,
} from '@/lib/poi-directory-map';
import {
  POI_KIND_FILTER_OPTIONS,
  poiStateFilterOptions,
  regionsInPoiRows,
  rowsForPoiKind,
} from '@/lib/poi-filter-helpers';
import { filterPlaces } from '@/lib/mountain-weather/places-browser';

const SOURCE_ID = 'poi-directory';
const LAYER_ID = 'poi-directory-dots';

function fitToRows(map: MlMap, rows: PoiBrowseRow[]) {
  const pins = poiDirectoryMapPins(rows);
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

export function PoiDirectoryMap({
  rows,
  initialState,
  initialRegion,
  initialKind,
}: {
  rows: PoiBrowseRow[];
  initialState: string;
  initialRegion: string;
  initialKind: string;
}) {
  const filterUrl = useFilterUrl({
    keys: ['q', 'state', 'region', 'kind'],
    preserve: ['view'],
    defaults: { state: initialState, region: initialRegion, kind: initialKind },
  });
  const query = filterUrl.q;
  const state = filterUrl.picked.state ?? initialState;
  const region = filterUrl.picked.region ?? initialRegion;
  const kind = filterUrl.picked.kind ?? initialKind;

  const mapRef = useRef<MlMap | null>(null);
  const rowsByIdRef = useRef(new Map<string, PoiBrowseRow>());
  const [mapInstance, setMapInstance] = useState<MlMap | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const mapDetail = useDirectoryMapDetail(mapInstance);

  const kindScoped = useMemo(() => rowsForPoiKind(rows, kind), [rows, kind]);
  const stateOptions = useMemo(() => poiStateFilterOptions(kindScoped), [kindScoped]);
  const regionScoped = useMemo(() => {
    let scoped = kindScoped;
    if (state !== 'all') scoped = scoped.filter((row) => row.state === state);
    return scoped;
  }, [kindScoped, state]);
  const regionOptions = useMemo(() => regionsInPoiRows(regionScoped), [regionScoped]);
  const showRegion = state !== 'all' && regionOptions.length > 1;

  const shown = useMemo(
    () => filterPlaces(rows, { query, state, region, kind }),
    [rows, query, state, region, kind],
  );

  useEffect(() => {
    rowsByIdRef.current = new Map(shown.map((row) => [row.id, row]));
    const map = mapRef.current;
    if (!map || !mapReady) return;
    syncScenePointsLayer(map, SOURCE_ID, LAYER_ID, poiDirectoryGeoJson(shown));
    fitToRows(map, shown);
  }, [shown, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const onClick = (event: MapLayerMouseEvent) => {
      const feature = event.features?.[0];
      if (!feature?.properties) return;
      const rowId = String(feature.properties.rowId ?? '');
      const row = rowsByIdRef.current.get(rowId);
      if (!row) return;
      mapDetail.openDetail(
        [poiBrowseRowPopupModel(row)],
        event.lngLat,
        { scope: 'catalog', id: `place:${row.id}` },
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

  if (mapFailed) {
    return <MapUnavailableFallback pins={[]} />;
  }

  return (
    <div className="table-stack">
      <UnifiedFilterBar
        query={query}
        onQueryChange={filterUrl.setQuery}
        searchPlaceholder="Search points of interest"
        shown={shown.length}
        total={rows.length}
        groups={[
          {
            id: 'kind',
            label: 'Category',
            value: kind,
            options: POI_KIND_FILTER_OPTIONS,
            onChange: (id) => filterUrl.setFacet('kind', id),
          },
          {
            id: 'state',
            label: 'State',
            value: state,
            options: stateOptions,
            onChange: (id) => filterUrl.setFacet('state', id),
          },
          ...(showRegion
            ? [
                {
                  id: 'region',
                  label: 'Region',
                  value: region,
                  options: [{ id: 'all', label: 'All regions' }, ...regionOptions.map(([id, label]) => ({ id, label }))],
                  onChange: (id: string) => filterUrl.setFacet('region', id),
                },
              ]
            : []),
        ]}
        hasActiveFilters={filterUrl.hasActive}
        onReset={filterUrl.reset}
      />

      <EmbeddedMapChrome
        detailOpen={mapDetail.open}
        payloads={mapDetail.payloads}
        onDetailBack={mapDetail.close}
        browse={(
          <div className="space-y-3 px-1 py-2 text-caption text-ink-2">
            <p>Tap a pin for summaries and a link to the full page.</p>
            <ul className="space-y-1 text-[10px] text-ink">
              {(Object.keys(POI_KIND_PIN_COLORS) as Array<keyof typeof POI_KIND_PIN_COLORS>).map((kindKey) => (
                <li key={kindKey} className="flex items-center gap-2">
                  <span
                    className="inline-block h-2.5 w-2.5 border border-black/20"
                    style={{ background: POI_KIND_PIN_COLORS[kindKey] }}
                  />
                  {POI_KIND_MAP_LABELS[kindKey]}
                </li>
              ))}
            </ul>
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

      {shown.length === 0 ? (
        <p className="text-meta text-ink-2">{rows.length === 0 ? 'No points of interest yet.' : 'Nothing matches.'}</p>
      ) : null}
    </div>
  );
}