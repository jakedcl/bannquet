import { allPeaks } from '@/lib/challenges';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import { distanceM } from '@/lib/peak-finder/geo';

/** Beyond this radius the derived “near …” line is omitted (shown as —). */
export const DERIVED_NEAR_MAX_MI = 10;

const DERIVED_NEAR_MAX_M = DERIVED_NEAR_MAX_MI * 1609.344;

/** Tighter radius for peak ↔ weather place cross-links (derived; labeled on page). */
export const DERIVED_CROSS_LINK_MAX_M = 3000;

export type NearCatalogPoint = {
  name: string;
  lat: number;
  lng: number;
};

let cachedCatalog: NearCatalogPoint[] | null = null;

export function nearCatalogPoints(): NearCatalogPoint[] {
  if (cachedCatalog) return cachedCatalog;
  const seen = new Set<string>();
  const points: NearCatalogPoint[] = [];
  const push = (name: string, lat: number, lng: number) => {
    const key = `${name.toLowerCase()}@${lat.toFixed(4)},${lng.toFixed(4)}`;
    if (seen.has(key)) return;
    seen.add(key);
    points.push({ name, lat, lng });
  };
  for (const peak of allPeaks()) push(peak.name, peak.lat, peak.lng);
  for (const place of allMountainPlaces()) push(place.name, place.lat, place.lng);
  cachedCatalog = points;
  return points;
}

export type DerivedCatalogLink =
  | { kind: 'peak'; name: string; href: string; distanceM: number }
  | { kind: 'place'; name: string; href: string; distanceM: number };

/** Nearest challenge peak or weather place within {@link DERIVED_NEAR_MAX_MI} mi, else null. */
export function derivedNearPlaceName(lat: number, lng: number, catalog = nearCatalogPoints()): string | null {
  let best: { name: string; distanceM: number } | null = null;
  for (const point of catalog) {
    const d = distanceM(lat, lng, point.lat, point.lng);
    if (d > DERIVED_NEAR_MAX_M) continue;
    if (!best || d < best.distanceM) best = { name: point.name, distanceM: d };
  }
  return best?.name ?? null;
}

/** Nearest peak or weather place with an href, within `maxM` metres (default list radius). */
export function derivedCatalogLink(
  lat: number,
  lng: number,
  maxM: number = DERIVED_NEAR_MAX_M,
): DerivedCatalogLink | null {
  let best: DerivedCatalogLink | null = null;
  for (const peak of allPeaks()) {
    const d = distanceM(lat, lng, peak.lat, peak.lng);
    if (d > maxM) continue;
    const candidate: DerivedCatalogLink = {
      kind: 'peak',
      name: peak.name,
      href: `/peaks/${peak.slug}`,
      distanceM: d,
    };
    if (!best || d < best.distanceM) best = candidate;
  }
  for (const place of allMountainPlaces()) {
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

export function derivedNearestWeatherPlace(
  lat: number,
  lng: number,
  maxM: number = DERIVED_CROSS_LINK_MAX_M,
): Extract<DerivedCatalogLink, { kind: 'place' }> | null {
  let best: Extract<DerivedCatalogLink, { kind: 'place' }> | null = null;
  for (const place of allMountainPlaces()) {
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

export function derivedNearestPeak(
  lat: number,
  lng: number,
  maxM: number = DERIVED_CROSS_LINK_MAX_M,
): Extract<DerivedCatalogLink, { kind: 'peak' }> | null {
  let best: Extract<DerivedCatalogLink, { kind: 'peak' }> | null = null;
  for (const peak of allPeaks()) {
    const d = distanceM(lat, lng, peak.lat, peak.lng);
    if (d > maxM) continue;
    const candidate = {
      kind: 'peak' as const,
      name: peak.name,
      href: `/peaks/${peak.slug}`,
      distanceM: d,
    };
    if (!best || d < best.distanceM) best = candidate;
  }
  return best;
}

/** Challenge peaks within `maxM` metres, nearest first. */
export function peaksNearPoint(
  lat: number,
  lng: number,
  maxM: number = DERIVED_CROSS_LINK_MAX_M,
): Array<Extract<DerivedCatalogLink, { kind: 'peak' }>> {
  const out: Array<Extract<DerivedCatalogLink, { kind: 'peak' }>> = [];
  for (const peak of allPeaks()) {
    const d = distanceM(lat, lng, peak.lat, peak.lng);
    if (d > maxM) continue;
    out.push({
      kind: 'peak',
      name: peak.name,
      href: `/peaks/${peak.slug}`,
      distanceM: d,
    });
  }
  out.sort((a, b) => a.distanceM - b.distanceM);
  return out;
}

export function communityMapHref(lng: number, lat: number, zoom = 12): string {
  const params = new URLSearchParams({
    lng: String(lng),
    lat: String(lat),
    zoom: String(zoom),
  });
  return `/map/community?${params.toString()}`;
}

/** Deep link for a pin on the backcountry or fishing map (put-ins use fishing). */
export function pinMapHref(input: { id: string; kind: string; lat: number; lng: number }, zoom = 13): string {
  const params = new URLSearchParams({
    pin: input.id,
    lat: String(input.lat),
    lng: String(input.lng),
    zoom: String(zoom),
  });
  const base = input.kind === 'put_in' ? '/map/fishing' : '/map/backcountry';
  return `${base}?${params.toString()}`;
}

export type PinSourceBucket = 'imported' | 'member';

export function pinSourceBucket(source: string | null | undefined): PinSourceBucket {
  return source ? 'imported' : 'member';
}

export function pinSourceFacetLabel(bucket: PinSourceBucket): string {
  return bucket === 'imported' ? 'Imported' : 'Member-made';
}