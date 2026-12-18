import 'server-only';
import { allPeaks, loadChallenges, type ChallengePeak } from '@/lib/challenges';
import { pairedPlaceId } from '@/lib/mountains';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { derivedNearestWeatherPlace } from '@/lib/pin-derived-near';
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

async function forecastHrefForPeak(
  peak: ChallengePeak & { listId: string },
  placesById: Map<string, Awaited<ReturnType<typeof allMountainPlaces>>[number]>,
): Promise<string> {
  const paired = await pairedPlaceId(peak.slug);
  if (paired) {
    const place = placesById.get(paired);
    if (place) return mountainWeatherPath(place.state, place.sectionId, place.id);
  }
  const near = await derivedNearestWeatherPlace(peak.lat, peak.lng);
  return near?.href ?? '';
}

export async function challengePeakMapCount(): Promise<number> {
  return (await allPeaks()).length;
}

/** Static GeoJSON for the 148 challenge-list summits (no duplicate catalog). */
export async function challengePeaksGeoJson(): Promise<GeoJSON.FeatureCollection> {
  const [challenges, peaks, places] = await Promise.all([loadChallenges(), allPeaks(), allMountainPlaces()]);
  const placesById = new Map(places.map((place) => [place.id, place]));
  const listShort = new Map(challenges.map((challenge) => [challenge.id, challenge.short]));
  const listName = new Map(challenges.map((challenge) => [challenge.id, challenge.name]));
  const features = await Promise.all(
    peaks.map(async (peak, index) => {
      const state = LIST_STATE[peak.listId] ?? '';
      const forecastHref = await forecastHrefForPeak(peak, placesById);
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
          sortKey: index,
          forecastHref,
        },
      };
    }),
  );
  return {
    type: 'FeatureCollection',
    features,
  };
}