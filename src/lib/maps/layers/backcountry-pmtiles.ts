import {
  MAP_PIN_HALO_COLOR,
  mapPinCircleLayout,
  mapPinHitCirclePaint,
  mapPinCircleRadius,
} from '@/lib/maps/map-pin-style';
import { exploreMemberOverlayBeforeId } from '@/lib/maps/map-overlay-stack';
import {
  type FilterSpecification,
  type Map as MlMap,
  type MapLayerMouseEvent,
  type Popup as MlPopup,
} from 'maplibre-gl';
import {
  openMapPopupFromHits,
  popupLngLatFromFeature,
  queryMapPopupHits,
  type BuildMapPopupModel,
} from '@/lib/maps/map-popup-router';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import {
  backcountryCountsUrl,
  backcountryPmtilesBaseUrl,
  backcountryPmtilesUrl,
} from '@/lib/maps/backcountry-tiles-config';
import {
  applyBackcountryLegendVisibility,
  backcountryLegendCountsFromLoad,
  backcountrySiteKindsOn,
} from './backcountry-legend-controls';
import { backcountryPopupModel } from './backcountry-popup';
import {
  challengePeaksInteractiveLayerIds,
  ensureChallengePeaksLayers,
  removeChallengePeaksLayers,
  setChallengePeaksLayerSync,
} from './challenge-peaks-layer';
import {
  BACKCOUNTRY_AT_TRAIL_LAYER,
  BACKCOUNTRY_BOUNDARY_LAYER,
  BACKCOUNTRY_KIND_PAINT,
  BACKCOUNTRY_POINT_KINDS,
  BACKCOUNTRY_POINTS_HIT_LAYER,
  BACKCOUNTRY_POINTS_LAYER,
  BACKCOUNTRY_PUBLIC_LAND_LAYER,
  BACKCOUNTRY_TRAIL_LAYER,
  PUBLIC_LAND_FILL,
} from './backcountry-meta';

const PMTILES_SOURCE = 'bannquet-backcountry-pmtiles-src';
type PmtilesHooks = {
  popup: MlPopup | null;
  enabled?: ReadonlySet<MapLegendGroupId>;
  onLegendCounts?: (counts: Record<string, number>) => void;
  countsLoaded: boolean;
  click: (event: MapLayerMouseEvent) => void;
  pointerOn: () => void;
  pointerOff: () => void;
};

const stateByMap = new WeakMap<MlMap, PmtilesHooks>();
let protocolPromise: Promise<void> | null = null;

async function ensurePmtilesProtocol(): Promise<void> {
  if (protocolPromise) return protocolPromise;
  protocolPromise = (async () => {
    const maplibregl = await import('maplibre-gl');
    const { Protocol } = await import('pmtiles');
    const protocol = new Protocol();
    maplibregl.addProtocol('pmtiles', protocol.tile);
  })();
  return protocolPromise;
}

function overlayBeforeId(map: MlMap): string | undefined {
  return exploreMemberOverlayBeforeId(map);
}

function pointKindFilter(): FilterSpecification {
  return ['in', ['get', 'kind'], ['literal', [...BACKCOUNTRY_POINT_KINDS]]];
}

function kindFilter(kind: string): FilterSpecification {
  return ['==', ['get', 'kind'], kind];
}

function ensurePmtilesLayers(map: MlMap, pmtilesFileUrl: string): void {
  const before = overlayBeforeId(map);

  if (!map.getSource(PMTILES_SOURCE)) {
    map.addSource(PMTILES_SOURCE, {
      type: 'vector',
      url: `pmtiles://${pmtilesFileUrl}`,
    });
  }

  if (!map.getLayer(BACKCOUNTRY_PUBLIC_LAND_LAYER)) {
    map.addLayer(
      {
        id: BACKCOUNTRY_PUBLIC_LAND_LAYER,
        type: 'fill',
        source: PMTILES_SOURCE,
        'source-layer': 'bcpoly',
        filter: kindFilter('public_land'),
        paint: {
          'fill-color': PUBLIC_LAND_FILL,
          'fill-opacity': ['interpolate', ['linear'], ['zoom'], 7, 0.22, 11, 0.3, 14, 0.34],
          'fill-outline-color': 'rgba(90, 61, 46, 0.15)',
        },
      },
      before,
    );
  }

  if (!map.getLayer(BACKCOUNTRY_BOUNDARY_LAYER)) {
    map.addLayer(
      {
        id: BACKCOUNTRY_BOUNDARY_LAYER,
        type: 'line',
        source: PMTILES_SOURCE,
        'source-layer': 'bclines',
        filter: kindFilter('park_boundary'),
        paint: {
          'line-color': BACKCOUNTRY_KIND_PAINT.park_boundary.color,
          'line-width': ['interpolate', ['linear'], ['zoom'], 5, 1, 10, 2],
          'line-opacity': 0.85,
        },
      },
      before,
    );
  }

  if (!map.getLayer(BACKCOUNTRY_TRAIL_LAYER)) {
    map.addLayer(
      {
        id: BACKCOUNTRY_TRAIL_LAYER,
        type: 'line',
        source: PMTILES_SOURCE,
        'source-layer': 'bclines',
        filter: kindFilter('trail'),
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': BACKCOUNTRY_KIND_PAINT.trail.color,
          'line-width': ['interpolate', ['linear'], ['zoom'], 0, 1, 10, 1.2, 13, 1.4, 16, 2.4],
          'line-dasharray': [2, 1.5],
          'line-opacity': 0.92,
        },
      },
      before,
    );
  }

  if (!map.getLayer(BACKCOUNTRY_AT_TRAIL_LAYER)) {
    map.addLayer(
      {
        id: BACKCOUNTRY_AT_TRAIL_LAYER,
        type: 'line',
        source: PMTILES_SOURCE,
        'source-layer': 'bclines',
        filter: kindFilter('at_trail'),
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': BACKCOUNTRY_KIND_PAINT.at_trail.color,
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.8, 13, 3.2, 16, 5],
          'line-opacity': 0.95,
        },
      },
      before,
    );
  }

  if (!map.getLayer(BACKCOUNTRY_POINTS_HIT_LAYER)) {
    map.addLayer(
      {
        id: BACKCOUNTRY_POINTS_HIT_LAYER,
        type: 'circle',
        source: PMTILES_SOURCE,
        'source-layer': 'bcpoints',
        filter: pointKindFilter(),
        layout: mapPinCircleLayout('sortKey'),
        paint: mapPinHitCirclePaint(),
      },
      before,
    );
  }

  if (!map.getLayer(BACKCOUNTRY_POINTS_LAYER)) {
    const colorExpr: unknown[] = ['match', ['get', 'kind']];
    for (const kind of BACKCOUNTRY_POINT_KINDS) {
      const paint = BACKCOUNTRY_KIND_PAINT[kind];
      colorExpr.push(kind, paint.color);
    }
    colorExpr.push(BACKCOUNTRY_KIND_PAINT.shelter.color);

    map.addLayer(
      {
        id: BACKCOUNTRY_POINTS_LAYER,
        type: 'circle',
        source: PMTILES_SOURCE,
        'source-layer': 'bcpoints',
        filter: pointKindFilter(),
        layout: mapPinCircleLayout('sortKey'),
        paint: {
          'circle-color': colorExpr as never,
          'circle-radius': mapPinCircleRadius(),
          'circle-stroke-width': 1,
          'circle-stroke-color': MAP_PIN_HALO_COLOR,
        },
      },
      before,
    );
  }

  ensureChallengePeaksLayers(map);
}

function interactiveLayerIds(): string[] {
  return [
    BACKCOUNTRY_TRAIL_LAYER,
    BACKCOUNTRY_AT_TRAIL_LAYER,
    BACKCOUNTRY_BOUNDARY_LAYER,
    BACKCOUNTRY_POINTS_LAYER,
    BACKCOUNTRY_POINTS_HIT_LAYER,
    ...challengePeaksInteractiveLayerIds(),
  ];
}

function attachInteractions(map: MlMap, options: { delegatePopupClicks?: boolean } = {}): void {
  let hooks = stateByMap.get(map);
  if (hooks) {
    for (const id of interactiveLayerIds()) {
      map.off('click', id, hooks.click);
    }
  } else {
    hooks = {
      popup: null,
      countsLoaded: false,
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

  for (const id of interactiveLayerIds()) {
    map.off('click', id, hooks.click);
    map.on('click', id, onClick);
    map.on('mouseenter', id, hooks.pointerOn);
    map.on('mouseleave', id, hooks.pointerOff);
  }
}

function applySiteKindFilter(map: MlMap, enabled: ReadonlySet<MapLegendGroupId>): void {
  const kinds = backcountrySiteKindsOn(enabled);
  const filter = (
    kinds.size === BACKCOUNTRY_POINT_KINDS.length
      ? pointKindFilter()
      : ['all', pointKindFilter(), ['in', ['get', 'kind'], ['literal', [...kinds]]]]
  ) as FilterSpecification;
  for (const id of [BACKCOUNTRY_POINTS_LAYER, BACKCOUNTRY_POINTS_HIT_LAYER]) {
    if (map.getLayer(id)) map.setFilter(id, filter);
  }
}

function removePmtilesLayers(map: MlMap): void {
  const hooks = stateByMap.get(map);
  hooks?.popup?.remove();
  if (hooks) {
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
    BACKCOUNTRY_AT_TRAIL_LAYER,
    BACKCOUNTRY_TRAIL_LAYER,
    BACKCOUNTRY_PUBLIC_LAND_LAYER,
    BACKCOUNTRY_BOUNDARY_LAYER,
  ]) {
    if (map.getLayer(id)) map.removeLayer(id);
  }
  if (map.getSource(PMTILES_SOURCE)) map.removeSource(PMTILES_SOURCE);
  removeChallengePeaksLayers(map);
}

async function loadLegendCounts(
  base: string,
  onLegendCounts?: (counts: Record<string, number>) => void,
): Promise<void> {
  try {
    const response = await fetch(backcountryCountsUrl(base));
    if (!response.ok) return;
    const body = (await response.json()) as {
      legendCounts?: Record<string, number>;
      featureCountByKind?: Record<string, number>;
    };
    const counts =
      body.legendCounts
      ?? backcountryLegendCountsFromLoad(body.featureCountByKind ?? {});
    onLegendCounts?.(counts);
  } catch {
    /* offline */
  }
}

export function syncBackcountryPmtilesLayer(
  map: MlMap,
  active: boolean,
  options?: {
    legendEnabled?: ReadonlySet<MapLegendGroupId>
    hidePeaksAtMountainPlaces?: boolean
    onLegendCounts?: (counts: Record<string, number>) => void
    delegatePopupClicks?: boolean
  },
): void {
  if (!active) {
    removePmtilesLayers(map);
    return;
  }

  const base = backcountryPmtilesBaseUrl();
  if (!base) return;

  void (async () => {
    await ensurePmtilesProtocol();
    ensurePmtilesLayers(map, backcountryPmtilesUrl(base));
    attachInteractions(map, { delegatePopupClicks: options?.delegatePopupClicks });
    const hooks = stateByMap.get(map)!;
    hooks.onLegendCounts = options?.onLegendCounts;
    if (options?.legendEnabled) {
      hooks.enabled = options.legendEnabled;
      applyBackcountryLegendVisibility(map, options.legendEnabled);
      setChallengePeaksLayerSync(map, {
        legendEnabled: options.legendEnabled,
        hidePeaksAtMountainPlaces: options.hidePeaksAtMountainPlaces ?? false,
      });
      applySiteKindFilter(map, options.legendEnabled);
    }
    if (!hooks.countsLoaded) {
      hooks.countsLoaded = true;
      void loadLegendCounts(base, options?.onLegendCounts);
    }
  })();
}