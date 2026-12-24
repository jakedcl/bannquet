import {
  MAP_PIN_HALO_COLOR,
  mapPinCircleLayout,
  mapPinHitCirclePaint,
  mapPinCircleRadius,
} from '@/lib/maps/map-pin-style';
import { exploreMemberOverlayBeforeId } from '@/lib/maps/map-overlay-stack';
import {
  type GeoJSONSource,
  type Map as MlMap,
  type MapLayerMouseEvent,
  type Popup as MlPopup,
} from 'maplibre-gl';
import { openMapPopup } from '@/components/map/mount-popup';
import { ensureRelatedLinksSlice } from '@/lib/maps/related-links-slice';
import {
  openMapPopupFromHits,
  popupLngLatFromFeature,
  queryMapPopupHits,
  type BuildMapPopupModel,
} from '@/lib/maps/map-popup-router';
import { communityPointsOnOwnLayer, type SplitBackcountryCollections } from '@/lib/backcountry/backcountry-merge';
import type { BackcountryLoadResult } from '@/lib/backcountry/load-result';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import {
  applyBackcountryLegendVisibility,
  backcountryLegendCountsFromLoad,
  backcountrySiteKindsOn,
} from './backcountry-legend-controls';
import { backcountryPmtilesEnabled } from '@/lib/maps/backcountry-tiles-config';
import { syncBackcountryPmtilesLayer } from './backcountry-pmtiles';
import { backcountryPopupModel } from './backcountry-popup';
import {
  challengePeaksInteractiveLayerIds,
  ensureChallengePeaksLayers,
  removeChallengePeaksLayers,
  setChallengePeaksLayerSync,
  syncChallengePeaksVisibility,
} from './challenge-peaks-layer';
import {
  BACKCOUNTRY_AT_TRAIL_LAYER,
  BACKCOUNTRY_AT_TRAIL_SOURCE,
  BACKCOUNTRY_BOUNDARY_LAYER,
  BACKCOUNTRY_BOUNDARY_SOURCE,
  BACKCOUNTRY_COMMUNITY_POINTS_HIT_LAYER,
  BACKCOUNTRY_COMMUNITY_POINTS_LAYER,
  BACKCOUNTRY_COMMUNITY_POINTS_SOURCE,
  BACKCOUNTRY_KIND_PAINT,
  BACKCOUNTRY_POINT_KINDS,
  BACKCOUNTRY_POINT_MIN_ZOOM,
  BACKCOUNTRY_POINTS_HIT_LAYER,
  BACKCOUNTRY_POINTS_LAYER,
  BACKCOUNTRY_PUBLIC_LAND_LAYER,
  BACKCOUNTRY_PUBLIC_LAND_MIN_ZOOM,
  BACKCOUNTRY_PUBLIC_LAND_SOURCE,
  BACKCOUNTRY_TRAIL_LAYER,
  BACKCOUNTRY_TRAIL_MIN_ZOOM,
  BACKCOUNTRY_TRAIL_SOURCE,
  PUBLIC_LAND_FILL,
  pointSourceId,
} from './backcountry-meta';

export { applyBackcountryLegendVisibility, backcountryLegendCountsFromLoad } from './backcountry-legend-controls';
export { BackcountryLegend } from './BackcountryLegend';
export {
  BACKCOUNTRY_INTERACTIVE_LAYER_IDS,
  BACKCOUNTRY_LAYER_IDS,
  BACKCOUNTRY_LEGEND_ENTRIES,
  type BackcountryLegendEntry,
} from './backcountry-meta';

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };
const BACKCOUNTRY_POINTS_SOURCE = 'bannquet-backcountry-points-src';

type FetchState = {
  abort: AbortController | null;
  communityAbort: AbortController | null;
  timer: ReturnType<typeof setTimeout> | null;
  popup: MlPopup | null;
  /** The legend rows that are on, and every site point of the last load, so a site kind can be filtered out. */
  enabled?: ReadonlySet<MapLegendGroupId>;
  sitePoints: GeoJSON.Feature[];
  communityPoints: GeoJSON.Feature[];
  communityCounts: Record<string, number>;
  viewportLegendCounts: Record<string, number>;
  /** Legend row totals from static PMTiles counts.json (official GIS only). */
  pmtilesLegendCounts?: Record<string, number>;
  click: (event: MapLayerMouseEvent) => void;
  pointerOn: () => void;
  pointerOff: () => void;
  onLegendCounts?: (counts: Record<string, number>) => void;
  hidePeaksAtMountainPlaces?: boolean;
};

const stateByMap = new WeakMap<MlMap, FetchState>();

function overlayBeforeId(map: MlMap): string | undefined {
  // Draw above community routes so trails and sites stay clickable; pins stay on top.
  return exploreMemberOverlayBeforeId(map);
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
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 7, 0.22, 11, 0.3, 14, 0.34],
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
        'line-width': ['interpolate', ['linear'], ['zoom'], 0, 1, 10, 1.2, 13, 1.4, 16, 2.4],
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
        // Heavier than the dashed hiking trail line, so the A.T. reads as the main line.
        'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.8, 13, 3.2, 16, 5],
        'line-opacity': 0.95,
      },
    }, before);
  }

  if (!map.getSource(BACKCOUNTRY_POINTS_SOURCE)) {
    map.addSource(BACKCOUNTRY_POINTS_SOURCE, {
      type: 'geojson',
      data: EMPTY,
    });
  }
  if (!map.getLayer(BACKCOUNTRY_POINTS_HIT_LAYER)) {
    map.addLayer({
      id: BACKCOUNTRY_POINTS_HIT_LAYER,
      type: 'circle',
      source: BACKCOUNTRY_POINTS_SOURCE,
      minzoom: BACKCOUNTRY_POINT_MIN_ZOOM,
      filter: ['!=', ['get', 'source'], 'community'],
      layout: mapPinCircleLayout('sortKey'),
      paint: mapPinHitCirclePaint(),
    }, before);
  }
  if (!map.getLayer(BACKCOUNTRY_POINTS_LAYER)) {
    const colorExpr: unknown[] = ['match', ['get', 'kind']];
    for (const kind of BACKCOUNTRY_POINT_KINDS) {
      const paint = BACKCOUNTRY_KIND_PAINT[kind];
      colorExpr.push(kind, paint.color);
    }
    colorExpr.push(BACKCOUNTRY_KIND_PAINT.shelter.color);
    map.addLayer({
      id: BACKCOUNTRY_POINTS_LAYER,
      type: 'circle',
      source: BACKCOUNTRY_POINTS_SOURCE,
      minzoom: BACKCOUNTRY_POINT_MIN_ZOOM,
      filter: ['!=', ['get', 'source'], 'community'],
      layout: mapPinCircleLayout('sortKey'),
      paint: {
        'circle-color': colorExpr as never,
        'circle-radius': mapPinCircleRadius(),
        'circle-stroke-width': 1,
        'circle-stroke-color': MAP_PIN_HALO_COLOR,
      },
    }, before);
  }

  ensureCommunityLayers(map);
  ensureChallengePeaksLayers(map);
  for (const kind of BACKCOUNTRY_POINT_KINDS) {
    const src = pointSourceId(kind);
    if (!map.getSource(src)) map.addSource(src, { type: 'geojson', data: EMPTY });
  }
}

/** Crew pins on the backcountry map (official GIS may come from PMTiles instead of viewport GeoJSON). */
function ensureCommunityLayers(map: MlMap): void {
  const before = overlayBeforeId(map);
  if (!map.getSource(BACKCOUNTRY_COMMUNITY_POINTS_SOURCE)) {
    map.addSource(BACKCOUNTRY_COMMUNITY_POINTS_SOURCE, { type: 'geojson', data: EMPTY });
  }
  if (!map.getLayer(BACKCOUNTRY_COMMUNITY_POINTS_HIT_LAYER)) {
    map.addLayer({
      id: BACKCOUNTRY_COMMUNITY_POINTS_HIT_LAYER,
      type: 'circle',
      source: BACKCOUNTRY_COMMUNITY_POINTS_SOURCE,
      layout: mapPinCircleLayout('sortKey'),
      paint: mapPinHitCirclePaint(),
    }, before);
  }
  if (!map.getLayer(BACKCOUNTRY_COMMUNITY_POINTS_LAYER)) {
    const colorExpr: unknown[] = ['match', ['get', 'kind']];
    for (const kind of BACKCOUNTRY_POINT_KINDS) {
      const paint = BACKCOUNTRY_KIND_PAINT[kind];
      colorExpr.push(kind, paint.color);
    }
    colorExpr.push(BACKCOUNTRY_KIND_PAINT.shelter.color);
    map.addLayer({
      id: BACKCOUNTRY_COMMUNITY_POINTS_LAYER,
      type: 'circle',
      source: BACKCOUNTRY_COMMUNITY_POINTS_SOURCE,
      layout: mapPinCircleLayout('sortKey'),
      paint: {
        'circle-color': colorExpr as never,
        'circle-radius': mapPinCircleRadius(),
        'circle-stroke-width': 1,
        'circle-stroke-color': MAP_PIN_HALO_COLOR,
      },
    }, before);
  }

}

function communityInteractiveLayerIds(): string[] {
  return [
    BACKCOUNTRY_COMMUNITY_POINTS_LAYER,
    BACKCOUNTRY_COMMUNITY_POINTS_HIT_LAYER,
  ];
}

function interactiveLayerIds(): string[] {
  return [
    BACKCOUNTRY_TRAIL_LAYER,
    BACKCOUNTRY_AT_TRAIL_LAYER,
    BACKCOUNTRY_BOUNDARY_LAYER,
    BACKCOUNTRY_POINTS_LAYER,
    BACKCOUNTRY_POINTS_HIT_LAYER,
    ...challengePeaksInteractiveLayerIds(),
    BACKCOUNTRY_COMMUNITY_POINTS_LAYER,
    BACKCOUNTRY_COMMUNITY_POINTS_HIT_LAYER,
  ];
}

function removeLayers(map: MlMap): void {
  const hooks = stateByMap.get(map);
  if (hooks) {
    hooks.popup?.remove();
    if (hooks.timer) clearTimeout(hooks.timer);
    if (hooks.abort) hooks.abort.abort();
    if (hooks.communityAbort) hooks.communityAbort.abort();
    for (const id of interactiveLayerIds()) {
      map.off('click', id, hooks.click);
      map.off('mouseenter', id, hooks.pointerOn);
      map.off('mouseleave', id, hooks.pointerOff);
    }
    stateByMap.delete(map);
  }

  for (const id of [
    BACKCOUNTRY_POINTS_HIT_LAYER,
    BACKCOUNTRY_POINTS_LAYER,
    BACKCOUNTRY_COMMUNITY_POINTS_HIT_LAYER,
    BACKCOUNTRY_COMMUNITY_POINTS_LAYER,
  ]) {
    if (map.getLayer(id)) map.removeLayer(id);
  }
  if (map.getSource(BACKCOUNTRY_POINTS_SOURCE)) map.removeSource(BACKCOUNTRY_POINTS_SOURCE);
  if (map.getSource(BACKCOUNTRY_COMMUNITY_POINTS_SOURCE)) map.removeSource(BACKCOUNTRY_COMMUNITY_POINTS_SOURCE);
  for (const kind of BACKCOUNTRY_POINT_KINDS) {
    const src = pointSourceId(kind);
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
  removeChallengePeaksLayers(map);
}

function attachInteractions(
  map: MlMap,
  layerIds: string[] = interactiveLayerIds(),
  options: { delegatePopupClicks?: boolean } = {},
): void {
  let hooks = stateByMap.get(map);
  if (hooks) {
    for (const id of layerIds) {
      map.off('click', id, hooks.click);
    }
  } else {
    hooks = {
      abort: null,
      communityAbort: null,
      timer: null,
      popup: null,
      sitePoints: [],
      communityPoints: [],
      communityCounts: {},
      viewportLegendCounts: {},
      click: () => {},
      pointerOn: () => { map.getCanvas().style.cursor = 'pointer'; },
      pointerOff: () => { map.getCanvas().style.cursor = ''; },
    };
    stateByMap.set(map, hooks);
  }

  const buildPopup: BuildMapPopupModel = (hit, lngLat) => {
    const properties = hit.feature.properties;
    if (!properties?.kind) return null;
    const at = popupLngLatFromFeature(hit.feature, lngLat);
    return backcountryPopupModel({ properties: properties as Record<string, string>, ...at });
  };

  const onClick = (event: MapLayerMouseEvent) => {
    void (async () => {
      const hits = queryMapPopupHits(map, event.point, interactiveLayerIds()).filter(
        (hit) => hit.feature.properties?.kind,
      );
      if (hits.length === 0) return;
      const at = popupLngLatFromFeature(hits[0]!.feature, event.lngLat);
      const popup = await openMapPopupFromHits(map, at, hits, buildPopup, {
        close: () => {
          hooks!.popup?.remove();
          hooks!.popup = null;
        },
        onOpen: (opened) => {
          hooks!.popup = opened;
        },
      });
      if (popup) hooks!.popup = popup;
    })();
  };
  hooks.click = onClick;

  if (options.delegatePopupClicks) return;

  for (const id of layerIds) {
    map.on('click', id, onClick);
    map.on('mouseenter', id, hooks.pointerOn);
    map.on('mouseleave', id, hooks.pointerOff);
  }
}

function removeCommunityLayers(map: MlMap): void {
  const hooks = stateByMap.get(map);
  if (hooks) {
    hooks.communityAbort?.abort();
    for (const id of communityInteractiveLayerIds()) {
      map.off('click', id, hooks.click);
      map.off('mouseenter', id, hooks.pointerOn);
      map.off('mouseleave', id, hooks.pointerOff);
    }
    hooks.communityPoints = [];
    hooks.communityCounts = {};
  }
  for (const id of communityInteractiveLayerIds()) {
    if (map.getLayer(id)) map.removeLayer(id);
  }
  if (map.getSource(BACKCOUNTRY_COMMUNITY_POINTS_SOURCE)) map.removeSource(BACKCOUNTRY_COMMUNITY_POINTS_SOURCE);
}

function syncBackcountryCommunityWithPmtiles(
  map: MlMap,
  active: boolean,
  origin: string,
  options?: {
    legendEnabled?: ReadonlySet<MapLegendGroupId>
    hidePeaksAtMountainPlaces?: boolean
    onLegendCounts?: (counts: Record<string, number>) => void
    delegatePopupClicks?: boolean
  },
): void {
  if (!active) {
    removeCommunityLayers(map);
    return;
  }
  ensureCommunityLayers(map);
  attachInteractions(map, communityInteractiveLayerIds(), { delegatePopupClicks: options?.delegatePopupClicks });
  const hooks = stateByMap.get(map)!;
  hooks.onLegendCounts = options?.onLegendCounts;
  if (options?.legendEnabled) {
    hooks.enabled = options.legendEnabled;
    showCommunityPoints(map);
  }
  void fetchCommunityPins(map, origin);
}

function siteKindsFilter(
  features: GeoJSON.Feature[],
  kinds: Set<string> | null,
): GeoJSON.Feature[] {
  return kinds
    ? features.filter((feature) => kinds.has(String(feature.properties?.kind ?? '')))
    : features;
}

/** Official GIS site points for the current viewport (crew pins use their own source). */
function showSitePoints(map: MlMap): void {
  const hooks = stateByMap.get(map);
  if (!hooks) return;
  const kinds = hooks.enabled ? backcountrySiteKindsOn(hooks.enabled) : null;
  (map.getSource(BACKCOUNTRY_POINTS_SOURCE) as GeoJSONSource | undefined)?.setData({
    type: 'FeatureCollection',
    features: siteKindsFilter(hooks.sitePoints, kinds),
  });
  showCommunityPoints(map);
}

/** Every crew pin at all zooms; hide ones that already show on the official layer after dedupe. */
function showCommunityPoints(map: MlMap): void {
  const hooks = stateByMap.get(map);
  if (!hooks) return;
  const kinds = hooks.enabled ? backcountrySiteKindsOn(hooks.enabled) : null;
  const filtered = siteKindsFilter(hooks.communityPoints, kinds);
  const onOwnLayer = communityPointsOnOwnLayer(filtered, hooks.sitePoints);
  (map.getSource(BACKCOUNTRY_COMMUNITY_POINTS_SOURCE) as GeoJSONSource | undefined)?.setData({
    type: 'FeatureCollection',
    features: onOwnLayer,
  });
}

function publishLegendCounts(map: MlMap, viewportCounts: Record<string, number>): void {
  const hooks = stateByMap.get(map);
  if (!hooks?.onLegendCounts) return;
  if (hooks.pmtilesLegendCounts) {
    const merged = { ...hooks.pmtilesLegendCounts };
    for (const kind of BACKCOUNTRY_POINT_KINDS) {
      merged[kind] = (merged[kind] ?? 0) + (hooks.communityCounts[kind] ?? 0);
    }
    hooks.onLegendCounts(merged);
    return;
  }
  hooks.onLegendCounts(backcountryLegendCountsFromLoad(viewportCounts, hooks.communityCounts));
}

/** Applies the legend: layer visibility for trails and land, and the site kinds that show. */
function applyLegend(
  map: MlMap,
  enabled: ReadonlySet<MapLegendGroupId>,
  hidePeaksAtMountainPlaces?: boolean,
): void {
  applyBackcountryLegendVisibility(map, enabled);
  const hooks = stateByMap.get(map);
  if (hooks && hidePeaksAtMountainPlaces != null) {
    hooks.hidePeaksAtMountainPlaces = hidePeaksAtMountainPlaces;
  }
  setChallengePeaksLayerSync(map, {
    legendEnabled: enabled,
    hidePeaksAtMountainPlaces: hidePeaksAtMountainPlaces ?? hooks?.hidePeaksAtMountainPlaces ?? false,
  });
  const state = stateByMap.get(map);
  if (!state) return;
  state.enabled = enabled;
  showSitePoints(map);
}

function applyData(map: MlMap, split: SplitBackcountryCollections): void {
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
  const hooks = stateByMap.get(map);
  if (hooks) {
    hooks.sitePoints = BACKCOUNTRY_POINT_KINDS.flatMap((kind) =>
      split.points[kind].filter((feature) => feature.properties?.source !== 'community'),
    );
  }
  const viewportCounts = countsFromSplit(split);
  if (hooks) hooks.viewportLegendCounts = viewportCounts;
  showSitePoints(map);
  publishLegendCounts(map, viewportCounts);
}

function communityFeaturesFromLoad(body: BackcountryLoadResult): GeoJSON.Feature[] {
  return body.features.filter((feature) => {
    const kind = feature.properties?.kind;
    return kind && (BACKCOUNTRY_POINT_KINDS as readonly string[]).includes(kind);
  });
}

function countsFromSplit(split: SplitBackcountryCollections): Record<string, number> {
  const counts: Record<string, number> = {
    trail: split.trails.length,
    at_trail: split.atTrails.length,
    public_land: split.publicLand.length,
    park_boundary: split.boundaries.length,
  };
  for (const kind of BACKCOUNTRY_POINT_KINDS) {
    counts[kind] = split.points[kind].filter((feature) => feature.properties?.source !== 'community').length;
  }
  return counts;
}

async function fetchCommunityPins(map: MlMap, origin: string): Promise<void> {
  const hooks = stateByMap.get(map);
  if (!hooks) return;
  hooks.communityAbort?.abort();
  const abort = new AbortController();
  hooks.communityAbort = abort;

  try {
    const response = await fetch(`${origin}/api/backcountry/community`, { signal: abort.signal });
    if (!response.ok) throw new Error(`backcountry community: ${response.status}`);
    const body = (await response.json()) as BackcountryLoadResult;
    if (abort.signal.aborted) return;
    hooks.communityPoints = communityFeaturesFromLoad(body);
    hooks.communityCounts = { ...body.counts };
    showCommunityPoints(map);
    publishLegendCounts(map, hooks.viewportLegendCounts);
  } catch {
    /* aborted or offline */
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
    const url = new URL(`${origin}/api/backcountry/viewport`);
    url.searchParams.set('bbox', bbox);
    url.searchParams.set('zoom', String(Math.round(zoom)));
    const response = await fetch(url, { signal: abort.signal });
    if (!response.ok) throw new Error(`backcountry viewport: ${response.status}`);
    const body = (await response.json()) as { split: SplitBackcountryCollections };
    if (abort.signal.aborted) return;
    applyData(map, body.split);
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

export function addBackcountryMapLayer(
  map: MlMap,
  origin: string,
  options?: {
    legendEnabled?: ReadonlySet<MapLegendGroupId>
    hidePeaksAtMountainPlaces?: boolean
    onLegendCounts?: (counts: Record<string, number>) => void
    delegatePopupClicks?: boolean
  },
): void {
  ensureLayers(map);
  attachInteractions(map, interactiveLayerIds(), { delegatePopupClicks: options?.delegatePopupClicks });
  const hooks = stateByMap.get(map);
  if (hooks) {
    hooks.onLegendCounts = options?.onLegendCounts;
    hooks.onLegendCounts?.(backcountryLegendCountsFromLoad({}));
  }
  if (options?.legendEnabled) applyLegend(map, options.legendEnabled, options.hidePeaksAtMountainPlaces);
  void fetchCommunityPins(map, origin);
  void fetchViewport(map, origin);
}

type MapWithBc = MlMap & { __bcMove?: () => void; __bcOrigin?: string };

export function backcountryPinDetailForId(
  map: MlMap,
  pinId: string,
): { lng: number; lat: number; properties: Record<string, string> } | null {
  const hooks = stateByMap.get(map);
  if (!hooks) return null;
  const pools = [...hooks.communityPoints, ...hooks.sitePoints];
  const feature = pools.find((row) => {
    const props = row.properties as Record<string, string> | undefined;
    if (!props) return false;
    return props.communityPinId === pinId || (props.source === 'community' && props.objectId === pinId);
  });
  if (!feature?.geometry || feature.geometry.type !== 'Point') return null;
  const [lng, lat] = feature.geometry.coordinates;
  if (typeof lng !== 'number' || typeof lat !== 'number') return null;
  return { lng, lat, properties: feature.properties as Record<string, string> };
}

/** Opens the shared popup when a deep link names a crew pin id. */
export async function tryOpenBackcountryPinPopup(map: MlMap, pinId: string): Promise<boolean> {
  const row = backcountryPinDetailForId(map, pinId);
  if (!row) return false;
  const hooks = stateByMap.get(map);
  if (!hooks) return false;
  await ensureRelatedLinksSlice();
  hooks.popup?.remove();
  hooks.popup = openMapPopup(
    map,
    { lng: row.lng, lat: row.lat },
    backcountryPopupModel({
      properties: row.properties,
      lng: row.lng,
      lat: row.lat,
    }),
  );
  return true;
}

export function syncBackcountryMapLayer(
  map: MlMap,
  active: boolean,
  origin: string,
  options?: {
    legendEnabled?: ReadonlySet<MapLegendGroupId>
    hidePeaksAtMountainPlaces?: boolean
    onLegendCounts?: (counts: Record<string, number>) => void
    delegatePopupClicks?: boolean
  },
): void {
  if (backcountryPmtilesEnabled()) {
    syncBackcountryPmtilesLayer(map, active, {
      ...options,
      delegatePopupClicks: options?.delegatePopupClicks,
      onLegendCounts: (legendFromTiles) => {
        const hooks = stateByMap.get(map);
        if (hooks) hooks.pmtilesLegendCounts = legendFromTiles;
        publishLegendCounts(map, {});
      },
    });
    syncBackcountryCommunityWithPmtiles(map, active, origin, options);
    return;
  }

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

  if (!stateByMap.get(map)) {
    addBackcountryMapLayer(map, origin, options);
  } else {
    const hooks = stateByMap.get(map)!;
    hooks.onLegendCounts = options?.onLegendCounts;
    ensureChallengePeaksLayers(map);
    if (options?.legendEnabled) applyLegend(map, options.legendEnabled, options.hidePeaksAtMountainPlaces);
  }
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