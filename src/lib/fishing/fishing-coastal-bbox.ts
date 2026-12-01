import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox';

/** Loose Northeast envelope for NOAA tide / coastal layers (west, south, east, north). */
export const FISHING_NE_COASTAL_BOUNDS = [-80, 38.85, -66.9, 47.46] as const;

function intersects(
  a: [number, number, number, number],
  b: readonly [number, number, number, number],
): boolean {
  const [aw, as, ae, an] = a;
  const [bw, bs, be, bn] = b;
  return aw < be && ae > bw && as < bn && an > bs;
}

/** True when the viewport is in the Northeast and far enough toward the coast for tide dots. */
export function fishingCoopsActiveForBbox(bbox: string): boolean {
  const parsed = parseBackcountryBbox(bbox);
  if (!parsed || !intersects(parsed, FISHING_NE_COASTAL_BOUNDS)) return false;
  const [, south, east, north] = parsed;
  if (north > 43.5) return true;
  if (east > -71.8) return true;
  if (south < 42 && east > -76) return true;
  return false;
}

/** Extra USGS flow dots: same Northeast envelope, any state GIS bbox, zoom ≥ 10 in the loader. */
export function fishingUsgsExtraActiveForBbox(bbox: string): boolean {
  const parsed = parseBackcountryBbox(bbox);
  if (!parsed) return false;
  return intersects(parsed, FISHING_NE_COASTAL_BOUNDS);
}