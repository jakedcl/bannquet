'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { LngLatBounds, type Map as MlMap, type MapLayerMouseEvent } from 'maplibre-gl';
import { usePathname, useRouter } from 'next/navigation';
import { EmbeddedMapShell } from '@/components/map/EmbeddedMapShell';
import { openMapPopup } from '@/components/map/mount-popup';
import { FilterPills } from '@/components/ui/FilterPills';
import { SearchBar } from '@/components/ui/SearchBar';
import { TableToolbar } from '@/components/ui/TableToolbar';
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
  pushPlacesFilters,
  regionsInRows,
  rowsForKind,
} from '@/components/weather/places-filter-helpers';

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
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [query, setQuery] = useState('');
  const state = initialState;
  const region = initialRegion;
  const kind = initialKind;

  const mapRef = useRef<MlMap | null>(null);
  const popupRef = useRef<ReturnType<typeof openMapPopup> | null>(null);
  const rowsByIdRef = useRef(new Map<string, PlaceBrowseTableRow>());
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);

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

  const setState = (id: string) => {
    pushPlacesFilters(router, pathname, startTransition, {
      state: id,
      region: 'all',
      kind,
      view: 'map',
    });
  };

  const setRegion = (id: string) => {
    pushPlacesFilters(router, pathname, startTransition, { state, region: id, kind, view: 'map' });
  };

  const setKind = (id: string) => {
    const scoped = rowsForKind(rows, id);
    const codes = new Set(scoped.map((row) => row.state));
    const nextState = state !== 'all' && !codes.has(state) ? 'all' : state;
    pushPlacesFilters(router, pathname, startTransition, {
      state: nextState,
      region: nextState === 'all' ? 'all' : region,
      kind: id,
      view: 'map',
    });
  };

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
      popupRef.current?.remove();
      popupRef.current = openMapPopup(map, event.lngLat, placeBrowseRowPopupModel(row));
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
  }, [mapReady]);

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
      <TableToolbar
        shown={shown.length}
        total={rows.length}
        countLabel={(shownCount, total) =>
          `${shownCount.toLocaleString('en-US')} ${shownCount === 1 ? 'place' : 'places'}${total != null && total !== shownCount ? ` of ${total.toLocaleString('en-US')}` : ''}`
        }
        search={<SearchBar value={query} onChange={setQuery} placeholder="Place name or region" />}
      >
        <FilterPills
          label="Kind"
          value={kind}
          onChange={setKind}
          options={[
            { id: 'all', label: 'All' },
            { id: 'mountain', label: 'Mountains' },
            { id: 'freshwater', label: 'Freshwater' },
            { id: 'saltwater', label: 'Saltwater' },
          ]}
        />
        <FilterPills label="State" value={state} onChange={setState} options={stateOptions} />
        {showRegionRow ? (
          <FilterPills
            label="Region"
            value={region}
            onChange={setRegion}
            options={[{ id: 'all', label: 'All' }, ...regionOptions.map(([id, label]) => ({ id, label }))]}
          />
        ) : null}
      </TableToolbar>

      <ul className="mb-2 flex flex-wrap gap-2 text-[10px]">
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

      <p className="mb-2 text-xs text-ink-2">
        {filtered ? 'Map shows filtered places. ' : ''}
        Tap a pin for conditions and a link to the place page. Same basemap and popup card as the site map.
      </p>

      <div className="h-[min(60vh,28rem)] w-full border border-hairline">
        <EmbeddedMapShell
          className="h-full w-full"
          center={MAP_CENTER}
          zoom={6}
          onMapLoad={(map) => {
            mapRef.current = map;
            map.on('error', (event) => {
              const msg = event.error?.message ?? String(event.error ?? '');
              if (/webgl|gpu|context/i.test(msg)) setMapFailed(true);
            });
            setMapReady(true);
          }}
        />
      </div>

      {shown.length === 0 ? (
        <p className="text-meta text-ink-2">{rows.length === 0 ? 'No places yet.' : 'Nothing matches.'}</p>
      ) : null}
    </div>
  );
}