import { allPeaks, loadChallenges, type ChallengePeak } from '@/lib/challenges';
import { pairedPlaceId } from '@/lib/mountains';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { derivedNearestWeatherPlace } from '@/lib/pin-derived-near';
import type { MountainStateCode } from '@/lib/mountain-weather/slugs';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';

export const CHALLENGE_PEAK_MAP_COLOR = '#1b6b42';

const LIST_STATE: Record<string, MountainStateCode> = {
  adk46: 'ny',
  cat3500: 'ny',
  nh48: 'nh',
  vt4000: 'vt',
  me4000: 'me',
};

const placesById = () => new Map(allMountainPlaces().map((place) => [place.id, place]));

function forecastHrefForPeak(peak: ChallengePeak & { listId: string }): string {
  const paired = pairedPlaceId(peak.slug);
  if (paired) {
    const place = placesById().get(paired);
    if (place) return mountainWeatherPath(place.state, place.sectionId, place.id);
  }
  const near = derivedNearestWeatherPlace(peak.lat, peak.lng);
  return near?.href ?? '';
}

export function challengePeakMapCount(): number {
  return allPeaks().length;
}

/** Static GeoJSON for the 148 challenge-list summits (no duplicate catalog). */
export function challengePeaksGeoJson(): GeoJSON.FeatureCollection {
  const listShort = new Map(loadChallenges().map((challenge) => [challenge.id, challenge.short]));
  const listName = new Map(loadChallenges().map((challenge) => [challenge.id, challenge.name]));
  return {
    type: 'FeatureCollection',
    features: allPeaks().map((peak, index) => {
      const state = LIST_STATE[peak.listId] ?? '';
      const forecastHref = forecastHrefForPeak(peak);
      return {
        type: 'Feature',
        id: peak.slug,
        geometry: { type: 'Point', coordinates: [peak.lng, peak.lat] },
        properties: {
          kind: 'challenge_peak',
          name: peak.name,
          slug: peak.slug,
          elevationFt: String(peak.elevationFt),
          listId: peak.listId,
          listShort: listShort.get(peak.listId) ?? peak.listId,
          listName: listName.get(peak.listId) ?? '',
          state,
          forecastHref,
          sortKey: String(800 + index),
        },
      };
    }),
  };
}