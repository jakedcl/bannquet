import { mapPinCircleLayout, mapPinCircleRadius, mapPinHitCirclePaint } from '@/lib/maps/map-pin-style';
import { exploreMemberOverlayBeforeId } from '@/lib/maps/map-overlay-stack';
import type { Map as MlMap } from 'maplibre-gl';
import type { GeoJSONSource } from 'maplibre-gl';
import { CHALLENGE_PEAK_MAP_COLOR } from '@/lib/maps/challenge-peaks-map-meta';
import { challengePeaksLayerFilter } from '@/lib/maps/challenge-peaks-map-sync';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import { backcountryEntryOn } from './backcountry-legend-controls';
import type { BackcountryLegendEntryId } from '@/lib/maps/registry/derive-backcountry';
import {
  CHALLENGE_PEAKS_HIT_LAYER,
  CHALLENGE_PEAKS_LAYER,
  CHALLENGE_PEAKS_SOURCE,
} from './backcountry-meta';

const CHALLENGE_PEAK_ENTRY: BackcountryLegendEntryId = 'challenge_peaks';

let cachedData: GeoJSON.FeatureCollection | null = null;
let loadPromise: Promise<GeoJSON.FeatureCollection> | null = null;

export type ChallengePeaksLayerSync = {
  legendEnabled?: ReadonlySet<MapLegendGroupId>;
  /** When true (Mountain forecasts pins on), list summits paired to a place draw only on that place pin. */
  hidePeaksAtMountainPlaces?: boolean;
};

const syncByMap = new WeakMap<MlMap, ChallengePeaksLayerSync>();

function loadGeoJson(): Promise<GeoJSON.FeatureCollection> {
  if (cachedData) return Promise.resolve(cachedData);
  if (!loadPromise) {
    loadPromise = fetch('/api/maps/challenge-peaks', { credentials: 'same-origin' })
      .then((res) => {
        if (!res.ok) throw new Error(`challenge-peaks: ${res.status}`);
        return res.json() as Promise<GeoJSON.FeatureCollection>;
      })
      .then((data) => {
        cachedData = data;
        return data;
      })
      .catch((error: unknown) => {
        loadPromise = null;
        throw error;
      });
  }
  return loadPromise;
}

function overlayBeforeId(map: MlMap): string | undefined {
  return exploreMemberOverlayBeforeId(map);
}

export function challengePeaksInteractiveLayerIds(): string[] {
  return [CHALLENGE_PEAKS_LAYER, CHALLENGE_PEAKS_HIT_LAYER];
}

function applyChallengePeaksLayerSync(map: MlMap): void {
  const sync = syncByMap.get(map);
  if (!sync?.legendEnabled) return;
  syncChallengePeaksVisibility(map, sync.legendEnabled);
  const filter = challengePeaksLayerFilter(sync.hidePeaksAtMountainPlaces ?? false);
  for (const id of challengePeaksInteractiveLayerIds()) {
    if (!map.getLayer(id)) continue;
    if (filter) map.setFilter(id, filter);
    else map.setFilter(id, null);
  }
}

export function setChallengePeaksLayerSync(map: MlMap, sync: ChallengePeaksLayerSync): void {
  syncByMap.set(map, sync);
  applyChallengePeaksLayerSync(map);
}

export function ensureChallengePeaksLayers(map: MlMap): void {
  const before = overlayBeforeId(map);
  void loadGeoJson()
    .then((data) => {
      if (!map.getStyle()) return;
      if (!map.getSource(CHALLENGE_PEAKS_SOURCE)) {
        map.addSource(CHALLENGE_PEAKS_SOURCE, { type: 'geojson', data });
      } else {
        (map.getSource(CHALLENGE_PEAKS_SOURCE) as GeoJSONSource).setData(data);
      }
      if (!map.getLayer(CHALLENGE_PEAKS_HIT_LAYER)) {
        map.addLayer(
          {
            id: CHALLENGE_PEAKS_HIT_LAYER,
            type: 'circle',
            source: CHALLENGE_PEAKS_SOURCE,
            layout: mapPinCircleLayout('sortKey'),
            paint: mapPinHitCirclePaint(),
          },
          before,
        );
      }
      if (!map.getLayer(CHALLENGE_PEAKS_LAYER)) {
        map.addLayer(
          {
            id: CHALLENGE_PEAKS_LAYER,
            type: 'circle',
            source: CHALLENGE_PEAKS_SOURCE,
            layout: mapPinCircleLayout('sortKey'),
            paint: {
              'circle-color': CHALLENGE_PEAK_MAP_COLOR,
              'circle-radius': ['+', mapPinCircleRadius(), 1.25],
              'circle-stroke-width': 2,
              'circle-stroke-color': '#0d3d24',
            },
          },
          before,
        );
      }
      applyChallengePeaksLayerSync(map);
    })
    .catch(() => {
      /* offline or API error; a later sync can retry load */
    });
}

export function syncChallengePeaksVisibility(map: MlMap, enabled: ReadonlySet<MapLegendGroupId>): void {
  if (!map.getLayer(CHALLENGE_PEAKS_LAYER)) return;
  const visible = backcountryEntryOn(enabled, CHALLENGE_PEAK_ENTRY);
  const layout = visible ? 'visible' : 'none';
  for (const id of challengePeaksInteractiveLayerIds()) {
    if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', layout);
  }
}

export function removeChallengePeaksLayers(map: MlMap): void {
  syncByMap.delete(map);
  for (const id of challengePeaksInteractiveLayerIds()) {
    if (map.getLayer(id)) map.removeLayer(id);
  }
  if (map.getSource(CHALLENGE_PEAKS_SOURCE)) map.removeSource(CHALLENGE_PEAKS_SOURCE);
}