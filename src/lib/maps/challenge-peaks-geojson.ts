import { loadChallengePeakCatalogRows } from '@/lib/maps/challenge-peaks-catalog.server';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import type { MountainStateCode } from '@/lib/mountain-weather/slugs';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import { distanceM } from '@/lib/peak-finder/geo';
import { DERIVED_CROSS_LINK_MAX_M } from '@/lib/pin-derived-near-constants';

export { CHALLENGE_PEAK_MAP_COLOR, CHALLENGE_PEAK_MAP_COUNT } from '@/lib/maps/challenge-peaks-map-meta';

const LIST_STATE: Record<string, MountainStateCode> = {
  adk46: 'ny',
  cat3500: 'ny',
  nh48: 'nh',
  vt4000: 'vt',
  me4000: 'me',
};

type ForecastPlace = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  state: MountainStateCode;
  sectionId: string;
};

function nearestForecastPlace(
  lat: number,
  lng: number,
  places: ForecastPlace[],
  maxM: number = DERIVED_CROSS_LINK_MAX_M,
): ForecastPlace | null {
  let best: { place: ForecastPlace; distanceM: number } | null = null;
  for (const place of places) {
    const d = distanceM(lat, lng, place.lat, place.lng);
    if (d > maxM) continue;
    if (!best || d < best.distanceM) best = { place, distanceM: d };
  }
  return best?.place ?? null;
}

function forecastHrefForPeak(
  peak: { lat: number; lng: number; placeId: string },
  placesById: Map<string, ForecastPlace>,
  places: ForecastPlace[],
): string {
  if (peak.placeId) {
    const place = placesById.get(peak.placeId);
    if (place) return mountainWeatherPath(place.state, place.sectionId, place.id);
  }
  const near = nearestForecastPlace(peak.lat, peak.lng, places);
  return near ? mountainWeatherPath(near.state, near.sectionId, near.id) : '';
}

/** GeoJSON for the 148 challenge-list summits from the catalog. */
export async function challengePeaksGeoJson(): Promise<GeoJSON.FeatureCollection> {
  const [peaks, places] = await Promise.all([loadChallengePeakCatalogRows(), allMountainPlaces()]);
  const placesById = new Map(places.map((place) => [place.id, place]));
  const features = peaks.map((peak, index) => {
    const state = LIST_STATE[peak.listId] ?? '';
    const forecastHref = forecastHrefForPeak(peak, placesById, places);
    return {
      type: 'Feature' as const,
      id: peak.slug,
      geometry: { type: 'Point' as const, coordinates: [peak.lng, peak.lat] },
      properties: {
        kind: 'challenge_peak',
        name: peak.name,
        slug: peak.slug,
        elevationFt: peak.elevationFt,
        listId: peak.listId,
        listShort: peak.listShort,
        listName: peak.listName,
        state,
        placeId: peak.placeId,
        sortKey: index,
        forecastHref,
      },
    };
  });
  return {
    type: 'FeatureCollection',
    features,
  };
}

export async function challengePeakMapCount(): Promise<number> {
  return (await loadChallengePeakCatalogRows()).length;
}
