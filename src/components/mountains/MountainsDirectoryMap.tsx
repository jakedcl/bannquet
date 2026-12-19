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
import {
  mountainBrowseMapPins,
  mountainBrowseRowPopupModel,
  mountainsDirectoryGeoJson,
  MOUNTAIN_MAP_PIN_COLOR,
} from '@/lib/mountains-directory-map';
import type { MountainTableRow } from '@/components/mountains/MountainsTable';
import { MOUNTAIN_TYPE_FILTER_OPTIONS, matchesMountainBrowseType } from '@/lib/mountains-browse-type';
import type { MountainsListFilterOption } from '@/components/mountains/MountainsTable';

const SOURCE_ID = 'mountains-directory';
const LAYER_ID = 'mountains-directory-dots';

function fitToRows(map: MlMap, rows: MountainTableRow[]) {
  const pins = mountainBrowseMapPins(rows);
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

export function MountainsDirectoryMap({
  rows,
  initialState,
  initialList,
  initialType,
  listOptions,
  peaksByList,
}: {
  rows: MountainTableRow[];
  initialState: string;
  initialList: string;
  initialType: string;
  listOptions: MountainsListFilterOption[];
  peaksByList: Record<string, string[]>;
}) {
  const peaksByListMap = useMemo(
    () => new Map(Object.entries(peaksByList).map(([id, slugs]) => [id, new Set(slugs)] as const)),
    [peaksByList],
  );
  const filterUrl = useFilterUrl({
    keys: ['q', 'state', 'list', 'type'],
    preserve: ['view'],
    defaults: { state: initialState, list: initialList, type: initialType },
  });
  const query = filterUrl.q;
  const state = filterUrl.picked.state ?? initialState;
  const list = filterUrl.picked.list ?? initialList;
  const type = filterUrl.picked.type ?? initialType;

  const mapRef = useRef<MlMap | null>(null);
  const rowsByIdRef = useRef(new Map<string, MountainTableRow>());
  const [mapInstance, setMapInstance] = useState<MlMap | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const mapDetail = useDirectoryMapDetail(mapInstance);

  const stateOptions = useMemo(() => {
    const found = new Set(rows.map((row) => row.state));
    return [
      { id: 'all', label: 'All states' },
      ...['ny', 'nh', 'vt', 'me'].filter((code) => found.has(code)).map((code) => ({ id: code, label: code.toUpperCase() })),
    ];
  }, [rows]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (needle && !row.name.toLowerCase().includes(needle) && !row.sectionTitle?.toLowerCase().includes(needle)) {
        return false;
      }
      if (state !== 'all' && row.state !== state) return false;
      if (list !== 'all') {
        const slugs = peaksByListMap.get(list);
        if (!slugs || !row.peakSlugs.some((slug) => slugs.has(slug))) return false;
      }
      if (!matchesMountainBrowseType(row, type)) return false;
      return true;
    });
  }, [rows, query, state, list, type]);

  const filtered = Boolean(query.trim() || state !== 'all' || list !== 'all' || type !== 'all');

  useEffect(() => {
    rowsByIdRef.current = new Map(shown.map((row) => [row.id, row]));
    const map = mapRef.current;
    if (!map || !mapReady) return;
    syncScenePointsLayer(map, SOURCE_ID, LAYER_ID, mountainsDirectoryGeoJson(shown));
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
        [mountainBrowseRowPopupModel(row)],
        event.lngLat,
        { scope: 'catalog', id: `mountain:${row.id}` },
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
        searchPlaceholder="Mountain or region"
        shown={shown.length}
        total={rows.length}
        countLabel={(shownCount, total) =>
          `${shownCount.toLocaleString('en-US')} ${shownCount === 1 ? 'mountain' : 'mountains'}${total != null && total !== shownCount ? ` of ${total.toLocaleString('en-US')}` : ''}`
        }
        groups={[
          {
            id: 'state',
            label: 'State',
            value: state,
            options: stateOptions,
            onChange: (id) => filterUrl.setFacet('state', id),
          },
          {
            id: 'list',
            label: 'List',
            value: list,
            options: listOptions,
            onChange: (id) => filterUrl.setFacet('list', id),
          },
          {
            id: 'type',
            label: 'Type',
            value: type,
            options: MOUNTAIN_TYPE_FILTER_OPTIONS,
            onChange: (id) => filterUrl.setFacet('type', id),
          },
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
            <p>
              {filtered ? 'Map shows filtered mountains. ' : null}
              Tap a pin for forecast dashboards and peak check-offs.
            </p>
            <p className="flex items-center gap-2 text-[10px] text-ink">
              <span
                className="inline-block h-2.5 w-2.5 border border-black/20"
                style={{ background: MOUNTAIN_MAP_PIN_COLOR }}
              />
              Mountains &amp; challenge peaks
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

      {shown.length === 0 ? (
        <p className="text-meta text-ink-2">{rows.length === 0 ? 'No mountains yet.' : 'Nothing matches.'}</p>
      ) : null}
    </div>
  );
}