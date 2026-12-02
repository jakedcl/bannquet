import { allPeaks } from '@/lib/challenges';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { distanceM } from '@/lib/peak-finder/geo';

/** Beyond this radius the derived “near …” line is omitted (shown as —). */
export const DERIVED_NEAR_MAX_MI = 10;

const DERIVED_NEAR_MAX_M = DERIVED_NEAR_MAX_MI * 1609.344;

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

export type PinSourceBucket = 'imported' | 'member';

export function pinSourceBucket(source: string | null | undefined): PinSourceBucket {
  return source ? 'imported' : 'member';
}

export function pinSourceFacetLabel(bucket: PinSourceBucket): string {
  return bucket === 'imported' ? 'Imported' : 'Member-made';
}