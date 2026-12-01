import { emptyFishingGisLoad, pushFishingGisFeature } from '@/lib/fishing/fishing-load-result';
import type { FishingGisLoadResult, FishingGisProperties, FishingState } from '@/lib/fishing/fishing-gis-types';
import { fishingCoopsActiveForBbox } from '@/lib/fishing/fishing-coastal-bbox';
import {
  coopsStationHref,
  thinTideStationsForZoom,
  tideStationsInBbox,
  tideStationsToEnrich,
  type CoopsTideStation,
} from '@/lib/fishing/coops-tide-catalog';
import { buildCoopsTideDetail } from '@/lib/fishing/coops-tide-detail';

export type CoopsTidesLoadOptions = { bbox: string; zoom: number };

const VALID_STATES = new Set<FishingState>([
  'NY', 'VT', 'NH', 'MA', 'PA', 'CT', 'RI', 'ME', 'NJ', 'DE', 'MD', 'DC', 'VA',
]);

function mapState(code: string): FishingState {
  const upper = code.toUpperCase();
  if (VALID_STATES.has(upper as FishingState)) return upper as FishingState;
  return 'MA';
}

function baseProperties(station: CoopsTideStation, detail?: string, sourceNote?: string): FishingGisProperties {
  return {
    kind: 'tide_station',
    name: station.name,
    source: 'coops',
    href: coopsStationHref(station.id),
    objectId: station.id,
    detail: detail ?? (station.waterTemp ? 'NOAA station with water temperature' : 'NOAA tide station'),
    sourceNote: sourceNote ?? 'NOAA CO-OPS',
    state: mapState(station.state),
  };
}

function featureFor(station: CoopsTideStation, props: FishingGisProperties): GeoJSON.Feature {
  return {
    type: 'Feature',
    id: `coops-tide-${station.id}`,
    geometry: { type: 'Point', coordinates: [station.lon, station.lat] },
    properties: props,
  };
}

export async function loadCoopsTidesFishing(options: CoopsTidesLoadOptions): Promise<FishingGisLoadResult> {
  if (!fishingCoopsActiveForBbox(options.bbox)) return emptyFishingGisLoad();

  const inView = tideStationsInBbox(options.bbox);
  const thinned = thinTideStationsForZoom(inView, options.zoom);
  if (thinned.length === 0) return emptyFishingGisLoad();

  const toEnrich = new Set(tideStationsToEnrich(thinned).map((s) => s.id));
  const result = emptyFishingGisLoad();
  const now = Date.now();

  const enriched = await Promise.all(
    thinned.map(async (station) => {
      if (!toEnrich.has(station.id)) {
        return featureFor(station, baseProperties(station, 'Open NOAA for the latest tide and water temperature.'));
      }
      try {
        const { detail, sourceNote } = await buildCoopsTideDetail(station, now);
        return featureFor(station, baseProperties(station, detail, sourceNote));
      } catch {
        return featureFor(station, baseProperties(station, 'Tide read failed — check NOAA.'));
      }
    }),
  );

  for (const row of enriched) {
    pushFishingGisFeature(result, row as GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>);
  }

  return result;
}