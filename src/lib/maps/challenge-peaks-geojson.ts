import { allPeaksFromFiles, loadChallengesFromFiles } from '@/lib/catalog/import/challenges-from-files';
import { pairedPlaceIdFromFiles } from '@/lib/catalog/import/mountains-from-files';
import { allMountainPlacesFromFiles } from '@/lib/mountain-weather/places-from-files';
import { derivedNearestWeatherPlaceFromFiles } from '@/lib/maps/related-links';
import type { MountainStateCode } from '@/lib/mountain-weather/slugs';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';

export { CHALLENGE_PEAK_MAP_COLOR, CHALLENGE_PEAK_MAP_COUNT } from '@/lib/maps/challenge-peaks-map-meta';

const LIST_STATE: Record<string, MountainStateCode> = {
  adk46: 'ny',
  cat3500: 'ny',
  nh48: 'nh',
  vt4000: 'vt',
  me4000: 'me',
};

function forecastHrefForPeak(
  peak: { slug: string; lat: number; lng: number; listId: string },
  placesById: Map<string, ReturnType<typeof allMountainPlacesFromFiles>[number]>,
): string {
  const paired = pairedPlaceIdFromFiles(peak.slug);
  if (paired) {
    const place = placesById.get(paired);
    if (place) return mountainWeatherPath(place.state, place.sectionId, place.id);
  }
  const near = derivedNearestWeatherPlaceFromFiles(peak.lat, peak.lng);
  return near?.href ?? '';
}

/** Static GeoJSON for the 148 challenge-list summits (list config + list-pairs; no Postgres). */
export function challengePeaksGeoJson(): GeoJSON.FeatureCollection {
  const challenges = loadChallengesFromFiles();
  const peaks = allPeaksFromFiles();
  const places = allMountainPlacesFromFiles();
  const placesById = new Map(places.map((place) => [place.id, place]));
  const listShort = new Map(challenges.map((challenge) => [challenge.id, challenge.short]));
  const listName = new Map(challenges.map((challenge) => [challenge.id, challenge.name]));
  const features = peaks.map((peak, index) => {
    const state = LIST_STATE[peak.listId] ?? '';
    const placeId = pairedPlaceIdFromFiles(peak.slug) ?? '';
    const forecastHref = forecastHrefForPeak(peak, placesById);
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
        listShort: listShort.get(peak.listId) ?? '',
        listName: listName.get(peak.listId) ?? '',
        state,
        placeId,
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

export function challengePeakMapCount(): number {
  return allPeaksFromFiles().length;
}