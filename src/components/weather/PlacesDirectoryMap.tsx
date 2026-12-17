'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { LngLatBounds, type Map as MlMap, type MapLayerMouseEvent } from 'maplibre-gl';
import { UnifiedFilterBar } from '@/components/catalog/UnifiedFilterBar';
import { useFilterUrl } from '@/components/catalog/useFilterUrl';
import { EmbeddedMapShell } from '@/components/map/EmbeddedMapShell';
import { EmbeddedMapChrome } from '@/components/map/EmbeddedMapChrome';
import { useDirectoryMapDetail } from '@/components/map/useDirectoryMapDetail';
import { MapUnavailableFallback } from '@/components/mountain-weather/MapUnavailableFallback';
import { filterPlaces } from '@/lib/mountain-weather/places-browser';
import { MAP_CENTER } from '@/lib/maps/map';
import { syncScenePointsLayer } from '@/lib/maps/map-scene/embed';
import {
  PLACE_KIND_MAP_LABELS,
  PLACE_KIND_PIN_COLORS,
  placeBrowseRowPopupModel,
  placesDirectoryGeoJson,
  placeDirectoryMapPins,
} from '@/lib/places-directory-map';
import type { PlaceBrowseTableRow } from '@/lib/places-browse-data';
import type { PlaceKind } from '@/lib/places-directory';
import {
  placeStateFilterOptions,
  regionsInRows,
  rowsForKind,
  stateCodesInRows,
} from '@/components/weather/places-filter-helpers';
import type { PlaceStateCode } from '@/lib/places-regions';

const SOURCE_ID = 'places-directory';
const LAYER_ID = 'places-directory-dots';

function fitToRows(map: MlMap, rows: PlaceBrowseTableRow[]) {
  const pins = placeDirectoryMapPins(rows);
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

export function PlacesDirectoryMap({
  rows,
  initialState,
  initialRegion,
  initialKind,
}: {
  rows: PlaceBrowseTableRow[];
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
  const rowsByIdRef = useRef(new Map<string, PlaceBrowseTableRow>());
  const [mapInstance, setMapInstance] = useState<MlMap | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const mapDetail = useDirectoryMapDetail(mapInstance);

  const kindScoped = useMemo(() => rowsForKind(rows, kind), [rows, kind]);
  const stateOptions = useMemo(() => placeStateFilterOptions(kindScoped), [kindScoped]);
  const regionScoped = useMemo(() => {
    let scoped = kindScoped;
    if (state !== 'all') scoped = scoped.filter((row) => row.state === state);
    return scoped;
  }, [kindScoped, state]);
  const regionOptions = useMemo(() => regionsInRows(regionScoped), [regionScoped]);
  const showRegionRow = state !== 'all' && regionOptions.length > 1;

  const shown = useMemo(
    () => filterPlaces(rows, { query, state, region, kind }),
    [rows, query, state, region, kind],
  );

  const filtered = Boolean(query.trim() || state !== 'all' || region !== 'all' || kind !== 'all');

  useEffect(() => {
    rowsByIdRef.current = new Map(shown.map((row) => [row.id, row]));
    const map = mapRef.current;
    if (!map || !mapReady) return;
    syncScenePointsLayer(map, SOURCE_ID, LAYER_ID, placesDirectoryGeoJson(shown));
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
        [placeBrowseRowPopupModel(row)],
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

  const kindLegend: { kind: PlaceKind; label: string }[] = [
    { kind: 'mountain', label: PLACE_KIND_MAP_LABELS.mountain },
    { kind: 'freshwater', label: PLACE_KIND_MAP_LABELS.freshwater },
    { kind: 'saltwater', label: PLACE_KIND_MAP_LABELS.saltwater },
  ];

  if (mapFailed) {
    const fallbackPins = placeDirectoryMapPins(shown).map((row) => ({
      title: row.name,
      href: row.href,
      icon: null,
      high: null,
      low: null,
      precip: null,
      wind: row.wind,
      windowLabel: '',
      phrase: row.hasForecast && row.tempF != null ? `Now ${row.tempF}°` : row.name,
      alert: row.alert?.event ?? null,
      placeId: row.id,
      lat: row.lat,
      lng: row.lng,
    }));
    return (
      <div className="table-stack">
        <MapUnavailableFallback pins={fallbackPins} />
      </div>
    );
  }

  return (
    <div className="table-stack">
      <UnifiedFilterBar
        query={query}
        onQueryChange={filterUrl.setQuery}
        searchPlaceholder="Place name or region"
        shown={shown.length}
        total={rows.length}
        countLabel={(shownCount, total) =>
          `${shownCount.toLocaleString('en-US')} ${shownCount === 1 ? 'place' : 'places'}${total != null && total !== shownCount ? ` of ${total.toLocaleString('en-US')}` : ''}`
        }
        groups={[
          {
            id: 'kind',
            label: 'Kind',
            value: kind,
            options: [
              { id: 'all', label: 'All' },
              { id: 'mountain', label: 'Mountains' },
              { id: 'freshwater', label: 'Freshwater' },
              { id: 'saltwater', label: 'Saltwater' },
            ],
            onChange: (id) => {
              const scoped = rowsForKind(rows, id);
              const codes = new Set(stateCodesInRows(scoped));
              const nextState = state !== 'all' && !codes.has(state as PlaceStateCode) ? 'all' : state;
              filterUrl.write({
                picked: {
                  kind: id,
                  state: nextState,
                  region: nextState === 'all' ? 'all' : region,
                },
              });
            },
          },
          {
            id: 'state',
            label: 'State',
            value: state,
            options: stateOptions,
            onChange: (id) => filterUrl.write({ picked: { state: id, region: 'all' } }),
          },
          ...(showRegionRow
            ? [{
                id: 'region',
                label: 'Region',
                value: region,
                options: [{ id: 'all', label: 'All' }, ...regionOptions.map(([id, label]) => ({ id, label }))],
                onChange: (id: string) => filterUrl.setFacet('region', id),
              }]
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
            <p>
              {filtered ? 'Map shows filtered places. ' : null}
              Tap a pin for conditions and a link to the place page.
            </p>
            <ul className="flex flex-wrap gap-2 text-[10px] text-ink">
              {kindLegend.map((row) => (
                <li key={row.kind} className="flex items-center gap-1 border border-hairline bg-white px-1.5 py-0.5">
                  <span
                    className="inline-block h-2.5 w-2.5 border border-black/20"
                    style={{ background: PLACE_KIND_PIN_COLORS[row.kind] }}
                  />
                  {row.label}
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
        <p className="text-meta text-ink-2">{rows.length === 0 ? 'No places yet.' : 'Nothing matches.'}</p>
      ) : null}
    </div>
  );
}