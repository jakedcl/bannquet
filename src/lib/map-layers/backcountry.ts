import {
  type GeoJSONSource,
  type Map as MlMap,
  type MapLayerMouseEvent,
  Popup as MlPopup,
} from 'maplibre-gl';
import { backcountrySourcesForBbox } from '@/lib/backcountry/source-routing';
import type { BackcountryApiSourceId } from '@/lib/backcountry/sources';
import type { BackcountryKind } from '@/lib/backcountry/types';
import type { BackcountryLoadResult } from '@/lib/backcountry/load-result';
import {
  BACKCOUNTRY_AT_TRAIL_LAYER,
  BACKCOUNTRY_AT_TRAIL_SOURCE,
  BACKCOUNTRY_BOUNDARY_LAYER,
  BACKCOUNTRY_BOUNDARY_SOURCE,
  BACKCOUNTRY_KIND_PAINT,
  BACKCOUNTRY_POINT_KINDS,
  BACKCOUNTRY_POINT_MIN_ZOOM,
  BACKCOUNTRY_PUBLIC_LAND_LAYER,
  BACKCOUNTRY_PUBLIC_LAND_MIN_ZOOM,
  BACKCOUNTRY_PUBLIC_LAND_SOURCE,
  BACKCOUNTRY_TRAIL_LAYER,
  BACKCOUNTRY_TRAIL_MIN_ZOOM,
  BACKCOUNTRY_TRAIL_SOURCE,
  PUBLIC_LAND_FILL,
  pointLayerId,
  pointSourceId,
} from './backcountry-meta';

export { BackcountryLegend } from './BackcountryLegend';
export {
  BACKCOUNTRY_INTERACTIVE_LAYER_IDS,
  BACKCOUNTRY_LAYER_IDS,
  BACKCOUNTRY_LEGEND_ENTRIES,
  type BackcountryLegendEntry,
} from './backcountry-meta';

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

type FetchState = {
  abort: AbortController | null;
  timer: ReturnType<typeof setTimeout> | null;
  popup: MlPopup;
  click: (event: MapLayerMouseEvent) => void;
  pointerOn: () => void;
  pointerOff: () => void;
};

const stateByMap = new WeakMap<MlMap, FetchState>();

function overlayBeforeId(map: MlMap): string | undefined {
  return (
    map.getLayer('explore-pin-hit')?.id ??
    map.getLayer('explore-route-casing')?.id ??
    map.getStyle().layers?.find((layer) => layer.id.startsWith('explore-'))?.id
  );
}

function line(parent: HTMLElement, text: string, className: string) {
  const node = document.createElement('p');
  node.className = className;
  node.textContent = text;
  parent.append(node);
}

const KIND_LABELS: Record<string, string> = {
  trail: 'Hiking trail',
  at_trail: 'Appalachian Trail',
  shelter: 'Lean-to / shelter',
  hut: 'Hut / lodge',
  campsite: 'Primitive campsite',
  firetower: 'Fire tower / lookout',
  parking: 'Trailhead parking',
  vista: 'Scenic vista',
  park_boundary: 'Park boundary',
};

function popupContent(properties: Record<string, string>): HTMLElement {
  const root = document.createElement('div');
  root.className = 'space-y-1 text-sm';
  line(root, properties.name || 'Feature', 'pr-6 font-bold');
  const kind = properties.kind ? (KIND_LABELS[properties.kind] ?? properties.kind) : '';
  if (kind) line(root, kind, 'text-ink-2');
  const source = properties.source ?? '';
  const state = properties.state ?? '';
  const meta = [state, source].filter(Boolean).join(' · ');
  if (meta) line(root, meta, 'text-caption text-ink-2');
  if (properties.href) {
    const link = document.createElement('a');
    link.href = properties.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.className = 'block font-bold underline';
    link.textContent = 'More info';
    root.append(link);
  }
  return root;
}

type SplitCollections = {
  trails: GeoJSON.Feature[];
  atTrails: GeoJSON.Feature[];
  boundaries: GeoJSON.Feature[];
  publicLand: GeoJSON.Feature[];
  points: Record<Exclude<BackcountryKind, 'trail' | 'at_trail'>, GeoJSON.Feature[]>;
};

function emptyPoints(): SplitCollections['points'] {
  return {
    shelter: [],
    hut: [],
    campsite: [],
    firetower: [],
    parking: [],
    vista: [],
  };
}

function mergeResults(
  loaded: { source: BackcountryApiSourceId; body: BackcountryLoadResult }[],
): SplitCollections {
  const split: SplitCollections = {
    trails: [],
    atTrails: [],
    boundaries: [],
    publicLand: [],
    points: emptyPoints(),
  };
  for (const { body } of loaded) {
    for (const feature of body.features) {
      const kind = feature.properties?.kind;
      if (kind === 'trail') split.trails.push(feature);
      else if (kind === 'at_trail') split.atTrails.push(feature);
      else if (kind === 'park_boundary') split.boundaries.push(feature);
      else if (kind === 'public_land') split.publicLand.push(feature);
      else if (kind && kind in split.points) {
        split.points[kind as keyof typeof split.points].push(feature);
      }
    }
  }

  const nhTrails = split.trails.some((f) => f.properties?.source === 'nh');
  const vtTrails = split.trails.some((f) => f.properties?.source === 'vt');
  const maTrails = split.trails.some((f) => f.properties?.source === 'ma');
  if (nhTrails || vtTrails || maTrails) {
    split.trails = split.trails.filter((f) => {
      const props = f.properties;
      if (!props || props.source !== 'usfs') return true;
      if (nhTrails && props.state === 'NH') return false;
      if (vtTrails && props.state === 'VT') return false;
      if (maTrails && props.state === 'MA') return false;
      return true;
    });
  }

  return split;
}

function ensureLayers(map: MlMap): void {
  const before = overlayBeforeId(map);

  if (!map.getSource(BACKCOUNTRY_PUBLIC_LAND_SOURCE)) {
    map.addSource(BACKCOUNTRY_PUBLIC_LAND_SOURCE, { type: 'geojson', data: EMPTY });
  }
  if (!map.getLayer(BACKCOUNTRY_PUBLIC_LAND_LAYER)) {
    map.addLayer({
      id: BACKCOUNTRY_PUBLIC_LAND_LAYER,
      type: 'fill',
      source: BACKCOUNTRY_PUBLIC_LAND_SOURCE,
      minzoom: BACKCOUNTRY_PUBLIC_LAND_MIN_ZOOM,
      paint: {
        'fill-color': PUBLIC_LAND_FILL,
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 7, 0.12, 11, 0.2, 14, 0.26],
        'fill-outline-color': 'rgba(90, 61, 46, 0.15)',
      },
    }, before);
  }

  if (!map.getSource(BACKCOUNTRY_BOUNDARY_SOURCE)) {
    map.addSource(BACKCOUNTRY_BOUNDARY_SOURCE, { type: 'geojson', data: EMPTY });
  }
  if (!map.getLayer(BACKCOUNTRY_BOUNDARY_LAYER)) {
    map.addLayer({
      id: BACKCOUNTRY_BOUNDARY_LAYER,
      type: 'line',
      source: BACKCOUNTRY_BOUNDARY_SOURCE,
      paint: {
        'line-color': BACKCOUNTRY_KIND_PAINT.park_boundary.color,
        'line-width': ['interpolate', ['linear'], ['zoom'], 5, 1, 10, 2],
        'line-opacity': 0.85,
      },
    }, before);
  }

  if (!map.getSource(BACKCOUNTRY_TRAIL_SOURCE)) {
    map.addSource(BACKCOUNTRY_TRAIL_SOURCE, { type: 'geojson', data: EMPTY });
  }
  if (!map.getLayer(BACKCOUNTRY_TRAIL_LAYER)) {
    map.addLayer({
      id: BACKCOUNTRY_TRAIL_LAYER,
      type: 'line',
      source: BACKCOUNTRY_TRAIL_SOURCE,
      minzoom: BACKCOUNTRY_TRAIL_MIN_ZOOM,
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': BACKCOUNTRY_KIND_PAINT.trail.color,
        'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.6, 13, 1.4, 16, 2.4],
        'line-dasharray': [2, 1.5],
        'line-opacity': 0.92,
      },
    }, before);
  }

  if (!map.getSource(BACKCOUNTRY_AT_TRAIL_SOURCE)) {
    map.addSource(BACKCOUNTRY_AT_TRAIL_SOURCE, { type: 'geojson', data: EMPTY });
  }
  if (!map.getLayer(BACKCOUNTRY_AT_TRAIL_LAYER)) {
    map.addLayer({
      id: BACKCOUNTRY_AT_TRAIL_LAYER,
      type: 'line',
      source: BACKCOUNTRY_AT_TRAIL_SOURCE,
      minzoom: BACKCOUNTRY_TRAIL_MIN_ZOOM,
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': BACKCOUNTRY_KIND_PAINT.at_trail.color,
        'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 13, 2, 16, 3],
        'line-opacity': 0.95,
      },
    }, before);
  }

  for (const kind of BACKCOUNTRY_POINT_KINDS) {
    const src = pointSourceId(kind);
    const id = pointLayerId(kind);
    const paint = BACKCOUNTRY_KIND_PAINT[kind];
    if (!map.getSource(src)) map.addSource(src, { type: 'geojson', data: EMPTY });
    if (!map.getLayer(id)) {
      map.addLayer({
        id,
        type: 'circle',
        source: src,
        minzoom: BACKCOUNTRY_POINT_MIN_ZOOM,
        paint: {
          'circle-radius': paint.radius ?? 4,
          'circle-color': paint.color,
          'circle-stroke-width': 1,
          'circle-stroke-color': '#1a1a1a',
        },
      }, before);
    }
  }
}

function interactiveLayerIds(): string[] {
  return [
    BACKCOUNTRY_TRAIL_LAYER,
    BACKCOUNTRY_AT_TRAIL_LAYER,
    BACKCOUNTRY_BOUNDARY_LAYER,
    ...BACKCOUNTRY_POINT_KINDS.map(pointLayerId),
  ];
}

function removeLayers(map: MlMap): void {
  const hooks = stateByMap.get(map);
  if (hooks) {
    hooks.popup.remove();
    if (hooks.timer) clearTimeout(hooks.timer);
    if (hooks.abort) hooks.abort.abort();
    for (const id of interactiveLayerIds()) {
      map.off('click', id, hooks.click);
      map.off('mouseenter', id, hooks.pointerOn);
      map.off('mouseleave', id, hooks.pointerOff);
    }
    stateByMap.delete(map);
  }

  for (const kind of BACKCOUNTRY_POINT_KINDS) {
    const id = pointLayerId(kind);
    const src = pointSourceId(kind);
    if (map.getLayer(id)) map.removeLayer(id);
    if (map.getSource(src)) map.removeSource(src);
  }
  if (map.getLayer(BACKCOUNTRY_AT_TRAIL_LAYER)) map.removeLayer(BACKCOUNTRY_AT_TRAIL_LAYER);
  if (map.getSource(BACKCOUNTRY_AT_TRAIL_SOURCE)) map.removeSource(BACKCOUNTRY_AT_TRAIL_SOURCE);
  if (map.getLayer(BACKCOUNTRY_TRAIL_LAYER)) map.removeLayer(BACKCOUNTRY_TRAIL_LAYER);
  if (map.getSource(BACKCOUNTRY_TRAIL_SOURCE)) map.removeSource(BACKCOUNTRY_TRAIL_SOURCE);
  if (map.getLayer(BACKCOUNTRY_PUBLIC_LAND_LAYER)) map.removeLayer(BACKCOUNTRY_PUBLIC_LAND_LAYER);
  if (map.getSource(BACKCOUNTRY_PUBLIC_LAND_SOURCE)) map.removeSource(BACKCOUNTRY_PUBLIC_LAND_SOURCE);
  if (map.getLayer(BACKCOUNTRY_BOUNDARY_LAYER)) map.removeLayer(BACKCOUNTRY_BOUNDARY_LAYER);
  if (map.getSource(BACKCOUNTRY_BOUNDARY_SOURCE)) map.removeSource(BACKCOUNTRY_BOUNDARY_SOURCE);
}

function attachInteractions(map: MlMap): void {
  let hooks = stateByMap.get(map);
  if (hooks) {
    for (const id of interactiveLayerIds()) {
      map.off('click', id, hooks.click);
    }
  } else {
    hooks = {
      abort: null,
      timer: null,
      popup: new MlPopup({ closeButton: true, maxWidth: '18rem', className: 'bnqt-popup', offset: 8 }),
      click: () => {},
      pointerOn: () => { map.getCanvas().style.cursor = 'pointer'; },
      pointerOff: () => { map.getCanvas().style.cursor = ''; },
    };
    stateByMap.set(map, hooks);
  }

  const onClick = (event: MapLayerMouseEvent) => {
    const properties = event.features?.[0]?.properties;
    if (!properties) return;
    hooks!.popup.remove();
    hooks!.popup
      .setLngLat(event.lngLat)
      .setDOMContent(popupContent(properties as Record<string, string>))
      .addTo(map);
  };
  hooks.click = onClick;

  for (const id of interactiveLayerIds()) {
    map.on('click', id, onClick);
    map.on('mouseenter', id, hooks.pointerOn);
    map.on('mouseleave', id, hooks.pointerOff);
  }
}

function applyData(map: MlMap, split: SplitCollections): void {
  (map.getSource(BACKCOUNTRY_PUBLIC_LAND_SOURCE) as GeoJSONSource | undefined)?.setData({
    type: 'FeatureCollection',
    features: split.publicLand,
  });
  (map.getSource(BACKCOUNTRY_TRAIL_SOURCE) as GeoJSONSource | undefined)?.setData({
    type: 'FeatureCollection',
    features: split.trails,
  });
  (map.getSource(BACKCOUNTRY_AT_TRAIL_SOURCE) as GeoJSONSource | undefined)?.setData({
    type: 'FeatureCollection',
    features: split.atTrails,
  });
  (map.getSource(BACKCOUNTRY_BOUNDARY_SOURCE) as GeoJSONSource | undefined)?.setData({
    type: 'FeatureCollection',
    features: split.boundaries,
  });
  for (const kind of BACKCOUNTRY_POINT_KINDS) {
    const src = pointSourceId(kind);
    (map.getSource(src) as GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: split.points[kind],
    });
  }
}

async function fetchViewport(map: MlMap, origin: string): Promise<void> {
  const hooks = stateByMap.get(map);
  if (!hooks) return;
  const bounds = map.getBounds();
  const bbox = `${bounds.getWest()},${bounds.getSouth()},${bounds.getEast()},${bounds.getNorth()}`;
  const zoom = map.getZoom();
  hooks.abort?.abort();
  const abort = new AbortController();
  hooks.abort = abort;

  try {
    const sources = backcountrySourcesForBbox(bbox);
    const loaded = await Promise.all(
      sources.map(async (source) => {
        const url = new URL(`${origin}/api/backcountry/${source}`);
        url.searchParams.set('bbox', bbox);
        url.searchParams.set('zoom', String(Math.round(zoom)));
        const response = await fetch(url, { signal: abort.signal });
        if (!response.ok) {
          return {
            source,
            body: { type: 'FeatureCollection', features: [], counts: {} } satisfies BackcountryLoadResult,
          };
        }
        return {
          source,
          body: (await response.json()) as BackcountryLoadResult,
        };
      }),
    );
    if (abort.signal.aborted) return;
    applyData(map, mergeResults(loaded));
  } catch {
    /* aborted or offline */
  }
}

function scheduleFetch(map: MlMap, origin: string): void {
  const hooks = stateByMap.get(map);
  if (!hooks) return;
  if (hooks.timer) clearTimeout(hooks.timer);
  hooks.timer = setTimeout(() => {
    hooks.timer = null;
    void fetchViewport(map, origin);
  }, 350);
}

export function removeBackcountryMapLayer(map: MlMap): void {
  removeLayers(map);
}

export function addBackcountryMapLayer(map: MlMap, origin: string): void {
  ensureLayers(map);
  attachInteractions(map);
  void fetchViewport(map, origin);
}

type MapWithBc = MlMap & { __bcMove?: () => void; __bcOrigin?: string };

export function syncBackcountryMapLayer(map: MlMap, active: boolean, origin: string): void {
  const m = map as MapWithBc;
  if (!active) {
    if (m.__bcMove) {
      map.off('moveend', m.__bcMove);
      m.__bcMove = undefined;
      m.__bcOrigin = undefined;
    }
    removeBackcountryMapLayer(map);
    return;
  }

  addBackcountryMapLayer(map, origin);
  if (!m.__bcMove) {
    m.__bcOrigin = origin;
    m.__bcMove = () => {
      if (m.__bcOrigin) scheduleFetch(map, m.__bcOrigin);
    };
    map.on('moveend', m.__bcMove);
  } else {
    m.__bcOrigin = origin;
  }
}