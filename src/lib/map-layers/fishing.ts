import {
  type GeoJSONSource,
  type Map as MlMap,
  type MapLayerMouseEvent,
  Popup as MlPopup,
} from 'maplibre-gl';
import type { FishingMapPlace, FreshwaterKind } from '@/lib/fishing/map-places';
import { mergeFishingParkingFeatures } from '@/lib/fishing/fishing-parking-dedupe';
import type { NyDecFishingLoadResult } from '@/lib/fishing/ny-dec-types';
import { NY_DEC_FISHING_INFO_URL } from '@/lib/fishing/ny-dec-types';
import type { ParkingArea } from '@/lib/fishing/pfr';
import { WATER_PIN_COLOR } from '@/lib/fishing/water-places';
import { syncDepthBasemapLayers } from '@/lib/map-depth';
import {
  decPointLayerId,
  decPointSourceId,
  FISHING_DEC_POINT_KINDS,
  FISHING_KIND_PAINT,
  FISHING_LINE_MIN_ZOOM,
  FISHING_PARKING_LAYER,
  FISHING_PARKING_SOURCE,
  FISHING_PFR_ACCESS_LAYER,
  FISHING_PFR_ACCESS_SOURCE,
  FISHING_PFR_MIN_ZOOM,
  FISHING_PLACE_LAYER_IDS,
  FISHING_SPECIAL_REG_LAYER,
  FISHING_SPECIAL_REG_SOURCE,
  FISHING_TROUT_STREAM_LAYER,
  FISHING_TROUT_STREAM_SOURCE,
  FISHING_LEGEND_ENTRIES,
  KINDS,
  layerId,
  sourceId,
  type FishingLegendEntry,
} from './fishing-meta';

export { FishingLegend } from './FishingLegend';
export {
  FISHING_INTERACTIVE_LAYER_IDS,
  FISHING_PARKING_LAYER,
  FISHING_PARKING_SOURCE,
  FISHING_PLACE_LAYER_IDS,
  FISHING_LEGEND_ENTRIES,
  type FishingLegendEntry,
} from './fishing-meta';

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

type PointCollection = {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    geometry: { type: 'Point'; coordinates: [number, number] };
    properties: Record<string, string>;
  }>;
};

type HookState = {
  popup: MlPopup;
  river: (event: MapLayerMouseEvent) => void;
  place: (event: MapLayerMouseEvent) => void;
  parking: (event: MapLayerMouseEvent) => void;
  dec: (event: MapLayerMouseEvent) => void;
  abort: AbortController | null;
  timer: ReturnType<typeof setTimeout> | null;
  parkingAreas: ParkingArea[];
};

const hooks = new WeakMap<MlMap, HookState>();

function collection(features: PointCollection['features']): PointCollection {
  return { type: 'FeatureCollection', features };
}

function placePoints(places: FishingMapPlace[], kind: FreshwaterKind): PointCollection {
  return collection(
    places.flatMap((place) => {
      if (place.kind !== kind) return [];
      return [{
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [place.lon, place.lat] },
        properties: {
          id: place.id,
          kind: place.kind,
          name: place.name,
          status: place.status ?? '',
          href:
            place.kind === 'River' && place.site
              ? `/fishing/${place.site}`
              : (place.href ?? ''),
          external: place.external ? 'true' : 'false',
          site: place.site ?? '',
        },
      }];
    }),
  );
}

function line(parent: HTMLElement, text: string, className: string) {
  const node = document.createElement('p');
  node.className = className;
  node.textContent = text;
  parent.append(node);
}

const DEC_KIND_LABELS: Record<string, string> = {
  trout_stream: 'Trout stream',
  special_regulation: 'Special fishing regulations',
  pfr_access: 'Public fishing rights',
  boat_launch: 'Boat launch',
  fishing_pier: 'Fishing pier / platform',
  dec_parking: 'DEC parking',
  pfr_parking: 'PFR parking',
};

function popupTitle(properties: Record<string, string>): string {
  const raw = (properties.name ?? properties.water ?? '').trim();
  if (raw) return raw;
  const kind = properties.kind ? (DEC_KIND_LABELS[properties.kind] ?? properties.kind) : 'Site';
  return kind;
}

function decPopup(properties: Record<string, string>): HTMLElement {
  const root = document.createElement('div');
  root.className = 'space-y-1 text-sm';
  line(root, popupTitle(properties), 'pr-6 font-bold');
  const label = properties.kind ? (DEC_KIND_LABELS[properties.kind] ?? properties.kind) : '';
  if (label) line(root, label, 'text-ink-2');
  if (properties.water && properties.water !== properties.name) line(root, properties.water, 'text-caption text-ink-2');
  const href = properties.href || NY_DEC_FISHING_INFO_URL;
  const link = document.createElement('a');
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.className = 'block font-bold underline';
  link.textContent = properties.source === 'ny-dec' ? 'NYSDEC' : 'Source info';
  root.append(link);
  return root;
}

function parkingPopup(properties: Record<string, string>): HTMLElement {
  const root = document.createElement('div');
  root.className = 'space-y-1 text-sm';
  line(root, popupTitle(properties), 'pr-6 font-bold');
  const place = [properties.town, properties.county].filter(Boolean).join(', ');
  if (place) line(root, place, 'text-ink-2');
  if (properties.road) line(root, properties.road, 'text-ink-2');
  if (properties.parkingNumber) line(root, `Parking ${properties.parkingNumber}`, 'text-ink-2');
  if (properties.stocked) line(root, `Stocked: ${properties.stocked}`, '');
  if (properties.troutPresent) line(root, `Trout present: ${properties.troutPresent}`, '');
  for (const [href, label] of [
    [properties.mapHref, 'PDF map'],
    [properties.rulesHref, 'Special regulations'],
    [properties.href, properties.source === 'ny-dec' ? 'NYSDEC' : 'Open data listing'],
  ] as const) {
    if (!href) continue;
    const link = document.createElement('a');
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.className = 'block font-bold underline';
    link.textContent = label;
    root.append(link);
  }
  return root;
}

function placePopup(properties: Record<string, string>): HTMLElement {
  const root = document.createElement('div');
  root.className = 'space-y-1 text-sm';
  line(root, properties.name || 'Water', 'pr-6 font-bold');
  if (properties.kind) line(root, properties.kind, 'text-ink-2');
  if (properties.status) line(root, properties.status, '');
  if (properties.href) {
    const link = document.createElement('a');
    link.href = properties.href;
    if (properties.external === 'true') {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    link.className = 'block font-bold underline';
    link.textContent = properties.external === 'true' ? 'Site' : 'Page';
    root.append(link);
  }
  return root;
}

function overlayBeforeId(map: MlMap): string | undefined {
  return (
    map.getLayer('explore-pin-hit')?.id ??
    map.getLayer('explore-pin-dot')?.id ??
    map.getStyle().layers?.find((layer) => layer.id.startsWith('explore-'))?.id
  );
}

function splitDecBody(body: NyDecFishingLoadResult) {
  const trout: GeoJSON.Feature[] = [];
  const special: GeoJSON.Feature[] = [];
  const pfr: GeoJSON.Feature[] = [];
  const boat: GeoJSON.Feature[] = [];
  const pier: GeoJSON.Feature[] = [];
  const parking: GeoJSON.Feature[] = [];

  for (const feature of body.features) {
    const kind = feature.properties?.kind;
    if (kind === 'trout_stream') trout.push(feature);
    else if (kind === 'special_regulation') special.push(feature);
    else if (kind === 'pfr_access') pfr.push(feature);
    else if (kind === 'boat_launch') boat.push(feature);
    else if (kind === 'fishing_pier') pier.push(feature);
    else if (kind === 'dec_parking') parking.push(feature);
  }

  return { trout, special, pfr, boat, pier, parking };
}

function ensureDecLayers(map: MlMap): void {
  const before = overlayBeforeId(map);

  const addLine = (
    id: string,
    src: string,
    color: string,
    dash: number[] | undefined,
    minzoom: number,
  ) => {
    if (!map.getSource(src)) map.addSource(src, { type: 'geojson', data: EMPTY });
    if (!map.getLayer(id)) {
      map.addLayer({
        id,
        type: 'line',
        source: src,
        minzoom,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': color,
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 14, 2.5],
          'line-opacity': 0.9,
          ...(dash ? { 'line-dasharray': dash } : {}),
        },
      }, before);
    }
  };

  addLine(
    FISHING_TROUT_STREAM_LAYER,
    FISHING_TROUT_STREAM_SOURCE,
    FISHING_KIND_PAINT.trout_stream.color,
    undefined,
    FISHING_LINE_MIN_ZOOM,
  );
  addLine(
    FISHING_SPECIAL_REG_LAYER,
    FISHING_SPECIAL_REG_SOURCE,
    FISHING_KIND_PAINT.special_regulation.color,
    [2, 1],
    FISHING_LINE_MIN_ZOOM,
  );

  if (!map.getSource(FISHING_PFR_ACCESS_SOURCE)) {
    map.addSource(FISHING_PFR_ACCESS_SOURCE, { type: 'geojson', data: EMPTY });
  }
  if (!map.getLayer(FISHING_PFR_ACCESS_LAYER)) {
    map.addLayer({
      id: FISHING_PFR_ACCESS_LAYER,
      type: 'fill',
      source: FISHING_PFR_ACCESS_SOURCE,
      minzoom: FISHING_PFR_MIN_ZOOM,
      paint: {
        'fill-color': FISHING_KIND_PAINT.pfr_access.color,
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 9, 0.18, 12, 0.28],
        'fill-outline-color': 'rgba(90, 61, 46, 0.45)',
      },
    }, before);
  }

  for (const kind of FISHING_DEC_POINT_KINDS) {
    const id = decPointLayerId(kind);
    const src = decPointSourceId(kind);
    const paint = FISHING_KIND_PAINT[kind];
    if (!map.getSource(src)) map.addSource(src, { type: 'geojson', data: EMPTY });
    if (!map.getLayer(id)) {
      map.addLayer({
        id,
        type: 'circle',
        source: src,
        minzoom: 8,
        paint: {
          'circle-radius': paint.radius ?? 4.5,
          'circle-color': paint.color,
          'circle-stroke-width': 1,
          'circle-stroke-color': '#1a1a1a',
        },
      }, before);
    }
  }
}

function applyDecData(map: MlMap, body: NyDecFishingLoadResult, parkingAreas: ParkingArea[]): void {
  const split = splitDecBody(body);
  const set = (src: string, features: GeoJSON.Feature[]) => {
    (map.getSource(src) as GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features,
    });
  };
  set(FISHING_TROUT_STREAM_SOURCE, split.trout);
  set(FISHING_SPECIAL_REG_SOURCE, split.special);
  set(FISHING_PFR_ACCESS_SOURCE, split.pfr);
  set(decPointSourceId('boat_launch'), split.boat);
  set(decPointSourceId('fishing_pier'), split.pier);

  const parkingMerged = mergeFishingParkingFeatures(
    parkingAreas,
    split.parking as GeoJSON.Feature<GeoJSON.Geometry, import('@/lib/fishing/ny-dec-types').NyDecFishingProperties>[],
  );
  (map.getSource(FISHING_PARKING_SOURCE) as GeoJSONSource | undefined)?.setData({
    type: 'FeatureCollection',
    features: parkingMerged,
  });
}

async function fetchDecViewport(map: MlMap, origin: string): Promise<void> {
  const state = hooks.get(map);
  if (!state) return;
  const bounds = map.getBounds();
  const bbox = `${bounds.getWest()},${bounds.getSouth()},${bounds.getEast()},${bounds.getNorth()}`;
  state.abort?.abort();
  const abort = new AbortController();
  state.abort = abort;
  try {
    const url = new URL(`${origin}/api/fishing/ny-dec`);
    url.searchParams.set('bbox', bbox);
    url.searchParams.set('zoom', String(Math.round(map.getZoom())));
    const response = await fetch(url, { signal: abort.signal });
    if (!response.ok || abort.signal.aborted) return;
    const body = (await response.json()) as NyDecFishingLoadResult;
    if (abort.signal.aborted) return;
    applyDecData(map, body, state.parkingAreas);
  } catch {
    /* aborted */
  }
}

function scheduleDecFetch(map: MlMap, origin: string): void {
  const state = hooks.get(map);
  if (!state) return;
  if (state.timer) clearTimeout(state.timer);
  state.timer = setTimeout(() => {
    state.timer = null;
    void fetchDecViewport(map, origin);
  }, 350);
}

function decInteractiveLayerIds(): string[] {
  return [
    FISHING_TROUT_STREAM_LAYER,
    FISHING_SPECIAL_REG_LAYER,
    FISHING_PFR_ACCESS_LAYER,
    ...FISHING_DEC_POINT_KINDS.map(decPointLayerId),
  ];
}

function detachHooks(map: MlMap): void {
  const state = hooks.get(map);
  if (!state) return;
  map.off('click', layerId('River'), state.river);
  for (const kind of ['Lake', 'Stocking'] as const) {
    map.off('click', layerId(kind), state.place);
  }
  map.off('click', FISHING_PARKING_LAYER, state.parking);
  for (const id of decInteractiveLayerIds()) {
    map.off('click', id, state.dec);
  }
  if (state.timer) clearTimeout(state.timer);
  state.abort?.abort();
  state.popup.remove();
  hooks.delete(map);
}

function removeDecLayers(map: MlMap): void {
  for (const kind of FISHING_DEC_POINT_KINDS) {
    const id = decPointLayerId(kind);
    const src = decPointSourceId(kind);
    if (map.getLayer(id)) map.removeLayer(id);
    if (map.getSource(src)) map.removeSource(src);
  }
  const pairs = [
    [FISHING_TROUT_STREAM_LAYER, FISHING_TROUT_STREAM_SOURCE],
    [FISHING_SPECIAL_REG_LAYER, FISHING_SPECIAL_REG_SOURCE],
    [FISHING_PFR_ACCESS_LAYER, FISHING_PFR_ACCESS_SOURCE],
  ] as const;
  for (const [layer, src] of pairs) {
    if (map.getLayer(layer)) map.removeLayer(layer);
    if (map.getSource(src)) map.removeSource(src);
  }
}

function removePlaceLayers(map: MlMap): void {
  detachHooks(map);
  for (const kind of KINDS) {
    const id = layerId(kind.id);
    if (map.getLayer(id)) map.removeLayer(id);
    const src = sourceId(kind.id);
    if (map.getSource(src)) map.removeSource(src);
  }
  if (map.getLayer(FISHING_PARKING_LAYER)) map.removeLayer(FISHING_PARKING_LAYER);
  if (map.getSource(FISHING_PARKING_SOURCE)) map.removeSource(FISHING_PARKING_SOURCE);
  removeDecLayers(map);
}

/** Remove bathymetry and freshwater layers from a MapLibre map. */
export function removeFishingMapLayer(map: MlMap): void {
  syncDepthBasemapLayers(map, false, '');
  removePlaceLayers(map);
}

type MapWithFish = MlMap & { __fishMove?: () => void; __fishOrigin?: string };

/** Topo bathymetry plus freshwater places and NYSDEC fishing layers. */
export function addFishingMapLayer(
  map: MlMap,
  options: {
    origin: string
    places: FishingMapPlace[]
    parking?: ParkingArea[]
    onRiverSite?: (site: string) => void
  },
): void {
  const before = overlayBeforeId(map);
  syncDepthBasemapLayers(map, true, options.origin);
  ensureDecLayers(map);

  for (const layer of KINDS) {
    const src = sourceId(layer.id);
    const id = layerId(layer.id);
    const data = placePoints(options.places, layer.id);
    if (!map.getSource(src)) {
      map.addSource(src, { type: 'geojson', data });
    } else {
      (map.getSource(src) as GeoJSONSource).setData(data);
    }
    if (!map.getLayer(id)) {
      map.addLayer(
        {
          id,
          type: 'circle',
          source: src,
          paint: {
            'circle-radius': layer.radius,
            'circle-color': WATER_PIN_COLOR[layer.id],
            'circle-stroke-width': 1,
            'circle-stroke-color': '#1a1a1a',
          },
        },
        before,
      );
    } else {
      map.moveLayer(id, before);
    }
  }

  const parkingAreas = options.parking ?? [];
  if (!map.getSource(FISHING_PARKING_SOURCE)) {
    map.addSource(FISHING_PARKING_SOURCE, { type: 'geojson', data: EMPTY });
  }
  if (!map.getLayer(FISHING_PARKING_LAYER)) {
    map.addLayer(
      {
        id: FISHING_PARKING_LAYER,
        type: 'circle',
        source: FISHING_PARKING_SOURCE,
        minzoom: 8,
        paint: {
          'circle-radius': 4,
          'circle-color': WATER_PIN_COLOR.parking,
          'circle-stroke-width': 1,
          'circle-stroke-color': '#1a1a1a',
        },
      },
      before,
    );
  } else {
    map.moveLayer(FISHING_PARKING_LAYER, before);
  }

  detachHooks(map);
  const popup = new MlPopup({ closeButton: true, maxWidth: '18rem', className: 'bnqt-popup', offset: 8 });
  const river = (event: MapLayerMouseEvent) => {
    const properties = event.features?.[0]?.properties;
    if (!properties) return;
    const site = properties.site;
    if (typeof site === 'string' && site && options.onRiverSite) {
      options.onRiverSite(site);
      return;
    }
    popup.remove();
    popup.setLngLat(event.lngLat).setDOMContent(placePopup(properties as Record<string, string>)).addTo(map);
  };
  const place = (event: MapLayerMouseEvent) => {
    const properties = event.features?.[0]?.properties;
    if (!properties) return;
    popup.remove();
    popup.setLngLat(event.lngLat).setDOMContent(placePopup(properties as Record<string, string>)).addTo(map);
  };
  const onParking = (event: MapLayerMouseEvent) => {
    const properties = event.features?.[0]?.properties;
    if (!properties) return;
    popup.remove();
    popup.setLngLat(event.lngLat).setDOMContent(parkingPopup(properties as Record<string, string>)).addTo(map);
  };
  const onDec = (event: MapLayerMouseEvent) => {
    const properties = event.features?.[0]?.properties;
    if (!properties) return;
    popup.remove();
    popup.setLngLat(event.lngLat).setDOMContent(decPopup(properties as Record<string, string>)).addTo(map);
  };

  const pointerOn = () => { map.getCanvas().style.cursor = 'pointer'; };
  const pointerOff = () => { map.getCanvas().style.cursor = ''; };

  map.on('click', layerId('River'), river);
  for (const kind of ['Lake', 'Stocking'] as const) {
    map.on('click', layerId(kind), place);
    map.on('mouseenter', layerId(kind), pointerOn);
    map.on('mouseleave', layerId(kind), pointerOff);
  }
  map.on('mouseenter', layerId('River'), pointerOn);
  map.on('mouseleave', layerId('River'), pointerOff);
  map.on('click', FISHING_PARKING_LAYER, onParking);
  map.on('mouseenter', FISHING_PARKING_LAYER, pointerOn);
  map.on('mouseleave', FISHING_PARKING_LAYER, pointerOff);
  for (const id of decInteractiveLayerIds()) {
    map.on('click', id, onDec);
    map.on('mouseenter', id, pointerOn);
    map.on('mouseleave', id, pointerOff);
  }

  hooks.set(map, {
    popup,
    river,
    place,
    parking: onParking,
    dec: onDec,
    abort: null,
    timer: null,
    parkingAreas,
  });
  void fetchDecViewport(map, options.origin);
}

export function syncFishingMapLayer(
  map: MlMap,
  active: boolean,
  options: {
    origin: string
    places: FishingMapPlace[]
    parking?: ParkingArea[]
    onRiverSite?: (site: string) => void
  },
): void {
  const m = map as MapWithFish;
  if (!active) {
    if (m.__fishMove) {
      map.off('moveend', m.__fishMove);
      m.__fishMove = undefined;
      m.__fishOrigin = undefined;
    }
    removeFishingMapLayer(map);
    return;
  }

  addFishingMapLayer(map, options);
  hooks.get(map)!.parkingAreas = options.parking ?? [];

  const state = hooks.get(map);
  if (state) state.parkingAreas = options.parking ?? [];

  if (!m.__fishMove) {
    m.__fishOrigin = options.origin;
    m.__fishMove = () => {
      if (m.__fishOrigin) scheduleDecFetch(map, m.__fishOrigin);
    };
    map.on('moveend', m.__fishMove);
  } else {
    m.__fishOrigin = options.origin;
  }
}