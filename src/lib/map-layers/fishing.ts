import {
  type GeoJSONSource,
  type Map as MlMap,
  type MapLayerMouseEvent,
  Popup as MlPopup,
} from 'maplibre-gl';
import type { FishingMapPlace, FreshwaterKind } from '@/lib/fishing/map-places';
import { mergeFishingGisLoads } from '@/lib/fishing/fishing-gis-client';
import {
  FISHING_GIS_KINDS,
  FISHING_STATE_ATTRIBUTION,
  type FishingGisKind,
  type FishingGisLoadResult,
  type FishingGisProperties,
} from '@/lib/fishing/fishing-gis-types';
import { NY_DEC_FISHING_INFO_URL } from '@/lib/fishing/ny-dec-types';
import { fishingSourcesForBbox } from '@/lib/fishing/fishing-source-routing';
import { mergeFishingParkingFeatures } from '@/lib/fishing/fishing-parking-dedupe';
import type { ParkingArea } from '@/lib/fishing/pfr';
import { WATER_PIN_COLOR } from '@/lib/fishing/water-places';
import { syncDepthBasemapLayers } from '@/lib/map-depth';
import {
  FISHING_FILL_MIN_ZOOM,
  FISHING_GIS_FILL_KINDS,
  FISHING_GIS_LINE_KINDS,
  FISHING_GIS_POINT_KINDS,
  FISHING_KIND_PAINT,
  FISHING_LINE_MIN_ZOOM,
  FISHING_PARKING_LAYER,
  FISHING_PARKING_SOURCE,
  FISHING_POINT_MIN_ZOOM,
  FISHING_LEGEND_ENTRIES,
  KINDS,
  gisLayerId,
  gisSourceId,
  layerId,
  sourceId,
  type FishingLegendEntry,
} from './fishing-meta';

export { FishingLegend } from './FishingLegend';
export {
  FISHING_FILL_MIN_ZOOM,
  FISHING_INTERACTIVE_LAYER_IDS,
  FISHING_LINE_MIN_ZOOM,
  FISHING_PARKING_LAYER,
  FISHING_PARKING_SOURCE,
  FISHING_PLACE_LAYER_IDS,
  FISHING_POINT_MIN_ZOOM,
  FISHING_LEGEND_ENTRIES,
  type FishingLegendEntry,
} from './fishing-meta';

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

type HookState = {
  popup: MlPopup;
  river: (event: MapLayerMouseEvent) => void;
  place: (event: MapLayerMouseEvent) => void;
  parking: (event: MapLayerMouseEvent) => void;
  gis: (event: MapLayerMouseEvent) => void;
  abort: AbortController | null;
  timer: ReturnType<typeof setTimeout> | null;
  parkingAreas: ParkingArea[];
};

const hooks = new WeakMap<MlMap, HookState>();

const GIS_KIND_LABELS: Record<FishingGisKind, string> = {
  trout_stream: 'Trout stream',
  special_regulation: 'Special fishing regulations',
  special_regulation_lake: 'Special regulation lake/pond',
  restricted_stream: 'Restricted stream',
  restricted_lake: 'Restricted lake/pond',
  pfr_access: 'Public fishing rights',
  streambank_fishing: 'Streambank fishing parcel',
  wild_trout: 'Wild trout water',
  boat_launch: 'Boat launch',
  fishing_pier: 'Fishing pier / platform',
  fishing_access: 'Fishing / boat access',
  dec_parking: 'Parking area',
  stocked_stream: 'Stocked stream',
  stocked_lake: 'Stocked lake',
  kids_pond: 'Kids fishing pond',
};

function placePoints(places: FishingMapPlace[], kind: FreshwaterKind) {
  return {
    type: 'FeatureCollection' as const,
    features: places.flatMap((place) => {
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
  };
}

function line(parent: HTMLElement, text: string, className: string) {
  const node = document.createElement('p');
  node.className = className;
  node.textContent = text;
  parent.append(node);
}

function popupTitle(properties: Record<string, string>): string {
  const raw = (properties.name ?? properties.water ?? '').trim();
  if (raw) return raw;
  const kind = properties.kind ? (GIS_KIND_LABELS[properties.kind as FishingGisKind] ?? properties.kind) : 'Site';
  return kind;
}

function gisPopup(properties: Record<string, string>): HTMLElement {
  const root = document.createElement('div');
  root.className = 'space-y-1 text-sm';
  line(root, popupTitle(properties), 'pr-6 font-bold');
  const label = properties.kind
    ? (GIS_KIND_LABELS[properties.kind as FishingGisKind] ?? properties.kind)
    : '';
  if (label) line(root, label, 'text-ink-2');
  if (properties.detail) line(root, properties.detail, 'text-caption text-ink-2');
  if (properties.water && properties.water !== properties.name) {
    line(root, properties.water, 'text-caption text-ink-2');
  }
  const source = properties.source ?? '';
  const href = properties.href || NY_DEC_FISHING_INFO_URL;
  const link = document.createElement('a');
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.className = 'block font-bold underline';
  link.textContent = FISHING_STATE_ATTRIBUTION[source as keyof typeof FISHING_STATE_ATTRIBUTION] ?? 'Source info';
  root.append(link);
  line(root, 'Planning use only. Do not trespass.', 'text-caption text-ink-2');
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

function byKind(features: GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[]) {
  const buckets = Object.fromEntries(FISHING_GIS_KINDS.map((k) => [k, [] as GeoJSON.Feature[]])) as Record<
    FishingGisKind,
    GeoJSON.Feature[]
  >;
  for (const feature of features) {
    const kind = feature.properties?.kind;
    if (kind && kind in buckets) buckets[kind].push(feature);
  }
  return buckets;
}

function ensureGisLayers(map: MlMap): void {
  const before = overlayBeforeId(map);

  for (const kind of FISHING_GIS_LINE_KINDS) {
    const id = gisLayerId(kind);
    const src = gisSourceId(kind);
    const paint = FISHING_KIND_PAINT[kind];
    const dash = kind === 'special_regulation' || kind === 'restricted_stream' ? [2, 1] : undefined;
    if (!map.getSource(src)) map.addSource(src, { type: 'geojson', data: EMPTY });
    if (!map.getLayer(id)) {
      map.addLayer({
        id,
        type: 'line',
        source: src,
        minzoom: FISHING_LINE_MIN_ZOOM,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': paint.color,
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 14, 2.5],
          'line-opacity': 0.9,
          ...(dash ? { 'line-dasharray': dash } : {}),
        },
      }, before);
    }
  }

  for (const kind of FISHING_GIS_FILL_KINDS) {
    const id = gisLayerId(kind);
    const src = gisSourceId(kind);
    const paint = FISHING_KIND_PAINT[kind];
  if (!map.getSource(src)) map.addSource(src, { type: 'geojson', data: EMPTY });
    if (!map.getLayer(id)) {
      map.addLayer({
        id,
        type: 'fill',
        source: src,
        minzoom: FISHING_FILL_MIN_ZOOM,
        paint: {
          'fill-color': paint.color,
          'fill-opacity': ['interpolate', ['linear'], ['zoom'], 9, 0.16, 12, 0.28],
          'fill-outline-color': 'rgba(90, 61, 46, 0.4)',
        },
      }, before);
    }
  }

  for (const kind of FISHING_GIS_POINT_KINDS) {
    const id = gisLayerId(kind);
    const src = gisSourceId(kind);
    const paint = FISHING_KIND_PAINT[kind];
    if (!map.getSource(src)) map.addSource(src, { type: 'geojson', data: EMPTY });
    if (!map.getLayer(id)) {
      map.addLayer({
        id,
        type: 'circle',
        source: src,
        minzoom: FISHING_POINT_MIN_ZOOM,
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

function applyGisData(map: MlMap, body: FishingGisLoadResult, parkingAreas: ParkingArea[]): void {
  const buckets = byKind(body.features);
  for (const kind of FISHING_GIS_KINDS) {
    if (kind === 'dec_parking') continue;
    const src = gisSourceId(kind);
    (map.getSource(src) as GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: buckets[kind],
    });
  }

  const parkingMerged = mergeFishingParkingFeatures(
    parkingAreas,
    buckets.dec_parking as GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[],
  );
  (map.getSource(FISHING_PARKING_SOURCE) as GeoJSONSource | undefined)?.setData({
    type: 'FeatureCollection',
    features: parkingMerged,
  });
}

function gisClickLayerIds(): string[] {
  return [
    ...FISHING_GIS_LINE_KINDS.map(gisLayerId),
    ...FISHING_GIS_FILL_KINDS.map(gisLayerId),
    ...FISHING_GIS_POINT_KINDS.map(gisLayerId),
  ];
}

async function fetchGisViewport(map: MlMap, origin: string): Promise<void> {
  const state = hooks.get(map);
  if (!state) return;
  const bounds = map.getBounds();
  const bbox = `${bounds.getWest()},${bounds.getSouth()},${bounds.getEast()},${bounds.getNorth()}`;
  const sources = fishingSourcesForBbox(bbox);
  state.abort?.abort();
  const abort = new AbortController();
  state.abort = abort;

  try {
    const loaded = await Promise.all(
      sources.map(async (source) => {
        const url = new URL(`${origin}/api/fishing/${source}`);
        url.searchParams.set('bbox', bbox);
        url.searchParams.set('zoom', String(Math.round(map.getZoom())));
        const response = await fetch(url, { signal: abort.signal });
        if (!response.ok) return { type: 'FeatureCollection', features: [], counts: {} } satisfies FishingGisLoadResult;
        return (await response.json()) as FishingGisLoadResult;
      }),
    );
    if (abort.signal.aborted) return;
    applyGisData(map, mergeFishingGisLoads(loaded), state.parkingAreas);
  } catch {
    /* aborted */
  }
}

function scheduleGisFetch(map: MlMap, origin: string): void {
  const state = hooks.get(map);
  if (!state) return;
  if (state.timer) clearTimeout(state.timer);
  state.timer = setTimeout(() => {
    state.timer = null;
    void fetchGisViewport(map, origin);
  }, 350);
}

function detachHooks(map: MlMap): void {
  const state = hooks.get(map);
  if (!state) return;
  map.off('click', layerId('River'), state.river);
  for (const kind of ['Lake', 'Stocking'] as const) {
    map.off('click', layerId(kind), state.place);
  }
  map.off('click', FISHING_PARKING_LAYER, state.parking);
  for (const id of gisClickLayerIds()) {
    map.off('click', id, state.gis);
  }
  if (state.timer) clearTimeout(state.timer);
  state.abort?.abort();
  state.popup.remove();
  hooks.delete(map);
}

function removeGisLayers(map: MlMap): void {
  for (const kind of FISHING_GIS_KINDS) {
    const id = gisLayerId(kind);
    const src = gisSourceId(kind);
    if (map.getLayer(id)) map.removeLayer(id);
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
  removeGisLayers(map);
}

export function removeFishingMapLayer(map: MlMap): void {
  syncDepthBasemapLayers(map, false, '');
  removePlaceLayers(map);
}

type MapWithFish = MlMap & { __fishMove?: () => void; __fishOrigin?: string };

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
  ensureGisLayers(map);

  for (const layer of KINDS) {
    const src = sourceId(layer.id);
    const id = layerId(layer.id);
    const data = placePoints(options.places, layer.id);
    if (!map.getSource(src)) map.addSource(src, { type: 'geojson', data });
    else (map.getSource(src) as GeoJSONSource).setData(data);
    if (!map.getLayer(id)) {
      map.addLayer({
        id,
        type: 'circle',
        source: src,
        paint: {
          'circle-radius': layer.radius,
          'circle-color': WATER_PIN_COLOR[layer.id],
          'circle-stroke-width': 1,
          'circle-stroke-color': '#1a1a1a',
        },
      }, before);
    } else {
      map.moveLayer(id, before);
    }
  }

  if (!map.getSource(FISHING_PARKING_SOURCE)) map.addSource(FISHING_PARKING_SOURCE, { type: 'geojson', data: EMPTY });
  if (!map.getLayer(FISHING_PARKING_LAYER)) {
    map.addLayer({
      id: FISHING_PARKING_LAYER,
      type: 'circle',
      source: FISHING_PARKING_SOURCE,
      minzoom: FISHING_POINT_MIN_ZOOM,
      paint: {
        'circle-radius': 4,
        'circle-color': WATER_PIN_COLOR.parking,
        'circle-stroke-width': 1,
        'circle-stroke-color': '#1a1a1a',
      },
    }, before);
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
  const onGis = (event: MapLayerMouseEvent) => {
    const properties = event.features?.[0]?.properties;
    if (!properties) return;
    popup.remove();
    popup.setLngLat(event.lngLat).setDOMContent(gisPopup(properties as Record<string, string>)).addTo(map);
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
  for (const id of gisClickLayerIds()) {
    map.on('click', id, onGis);
    map.on('mouseenter', id, pointerOn);
    map.on('mouseleave', id, pointerOff);
  }

  hooks.set(map, {
    popup,
    river,
    place,
    parking: onParking,
    gis: onGis,
    abort: null,
    timer: null,
    parkingAreas: options.parking ?? [],
  });
  void fetchGisViewport(map, options.origin);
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
  const state = hooks.get(map);
  if (state) state.parkingAreas = options.parking ?? [];

  if (!m.__fishMove) {
    m.__fishOrigin = options.origin;
    m.__fishMove = () => {
      if (m.__fishOrigin) scheduleGisFetch(map, m.__fishOrigin);
    };
    map.on('moveend', m.__fishMove);
  } else {
    m.__fishOrigin = options.origin;
  }
}