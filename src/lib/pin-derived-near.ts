import { allPeaks } from '@/lib/challenges';
import { pairedPlaceId } from '@/lib/mountains';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { mountainWeatherPath, placeHref } from '@/lib/mountain-weather/slugs';
import { distanceM } from '@/lib/peak-finder/geo';

import { DERIVED_CROSS_LINK_MAX_M, DERIVED_NEAR_MAX_MI } from '@/lib/pin-derived-near-constants';

export { DERIVED_CROSS_LINK_MAX_M, DERIVED_NEAR_MAX_MI } from '@/lib/pin-derived-near-constants';

const DERIVED_NEAR_MAX_M = DERIVED_NEAR_MAX_MI * 1609.344;

export type NearCatalogPoint = {
  name: string;
  lat: number;
  lng: number;
};

let cachedCatalog: NearCatalogPoint[] | null = null;

export async function nearCatalogPoints(): Promise<NearCatalogPoint[]> {
  if (cachedCatalog) return cachedCatalog;
  const seen = new Set<string>();
  const points: NearCatalogPoint[] = [];
  const push = (name: string, lat: number, lng: number) => {
    const key = `${name.toLowerCase()}@${lat.toFixed(4)},${lng.toFixed(4)}`;
    if (seen.has(key)) return;
    seen.add(key);
    points.push({ name, lat, lng });
  };
  for (const peak of await allPeaks()) push(peak.name, peak.lat, peak.lng);
  for (const place of await allMountainPlaces()) push(place.name, place.lat, place.lng);
  cachedCatalog = points;
  return points;
}

export type DerivedCatalogLink =
  | { kind: 'peak'; name: string; href: string; distanceM: number }
  | { kind: 'place'; name: string; href: string; distanceM: number };

/** Nearest challenge peak or weather place within {@link DERIVED_NEAR_MAX_MI} mi, else null. */
export async function derivedNearPlaceName(
  lat: number,
  lng: number,
  catalog?: NearCatalogPoint[],
): Promise<string | null> {
  const points = catalog ?? (await nearCatalogPoints());
  let best: { name: string; distanceM: number } | null = null;
  for (const point of points) {
    const d = distanceM(lat, lng, point.lat, point.lng);
    if (d > DERIVED_NEAR_MAX_M) continue;
    if (!best || d < best.distanceM) best = { name: point.name, distanceM: d };
  }
  return best?.name ?? null;
}

/** Nearest peak or weather place with an href, within `maxM` metres (default list radius). */
export async function derivedCatalogLink(
  lat: number,
  lng: number,
  maxM: number = DERIVED_NEAR_MAX_M,
): Promise<DerivedCatalogLink | null> {
  let best: DerivedCatalogLink | null = null;
  for (const peak of await allPeaks()) {
    const d = distanceM(lat, lng, peak.lat, peak.lng);
    if (d > maxM) continue;
    const candidate: DerivedCatalogLink = {
      kind: 'peak',
      name: peak.name,
      href: placeHref((await pairedPlaceId(peak.slug)) ?? peak.slug),
      distanceM: d,
    };
    if (!best || d < best.distanceM) best = candidate;
  }
  for (const place of await allMountainPlaces()) {
    const d = distanceM(lat, lng, place.lat, place.lng);
    if (d > maxM) continue;
    const candidate: DerivedCatalogLink = {
      kind: 'place',
      name: place.name,
      href: mountainWeatherPath(place.state, place.sectionId, place.id),
      distanceM: d,
    };
    if (!best || d < best.distanceM) best = candidate;
  }
  return best;
}

export async function derivedNearestWeatherPlace(
  lat: number,
  lng: number,
  maxM: number = DERIVED_CROSS_LINK_MAX_M,
): Promise<Extract<DerivedCatalogLink, { kind: 'place' }> | null> {
  let best: Extract<DerivedCatalogLink, { kind: 'place' }> | null = null;
  for (const place of await allMountainPlaces()) {
    const d = distanceM(lat, lng, place.lat, place.lng);
    if (d > maxM) continue;
    const candidate = {
      kind: 'place' as const,
      name: place.name,
      href: mountainWeatherPath(place.state, place.sectionId, place.id),
      distanceM: d,
    };
    if (!best || d < best.distanceM) best = candidate;
  }
  return best;
}

export async function derivedNearestPeak(
  lat: number,
  lng: number,
  maxM: number = DERIVED_CROSS_LINK_MAX_M,
): Promise<Extract<DerivedCatalogLink, { kind: 'peak' }> | null> {
  let best: Extract<DerivedCatalogLink, { kind: 'peak' }> | null = null;
  for (const peak of await allPeaks()) {
    const d = distanceM(lat, lng, peak.lat, peak.lng);
    if (d > maxM) continue;
    const candidate = {
      kind: 'peak' as const,
      name: peak.name,
      href: placeHref((await pairedPlaceId(peak.slug)) ?? peak.slug),
      distanceM: d,
    };
    if (!best || d < best.distanceM) best = candidate;
  }
  return best;
}

/** Challenge peaks within `maxM` metres, nearest first. */
export async function peaksNearPoint(
  lat: number,
  lng: number,
  maxM: number = DERIVED_CROSS_LINK_MAX_M,
): Promise<Array<Extract<DerivedCatalogLink, { kind: 'peak' }>>> {
  const out: Array<Extract<DerivedCatalogLink, { kind: 'peak' }>> = [];
  for (const peak of await allPeaks()) {
    const d = distanceM(lat, lng, peak.lat, peak.lng);
    if (d > maxM) continue;
    out.push({
      kind: 'peak',
      name: peak.name,
      href: placeHref((await pairedPlaceId(peak.slug)) ?? peak.slug),
      distanceM: d,
    });
  }
  out.sort((a, b) => a.distanceM - b.distanceM);
  return out;
}

export { communityMapDeepLink as communityMapHref, pinMapDeepLink as pinMapHref } from '@/lib/maps/map-scene/deep-link';

export { pinSourceBucket, pinSourceFacetLabel, type PinSourceBucket } from '@/lib/pin-source';