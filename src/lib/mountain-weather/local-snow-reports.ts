import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import type { IemLsrSnowEvent } from '@/lib/mountain-weather/snow-types';

export const LOCAL_SNOW_RADIUS_MI = 35;

/** Reports this close to the newest nearby one count as the same snowfall. */
const SAME_SNOWFALL_MS = 24 * 60 * 60 * 1000;

/**
 * The latest snowfall near a place (within the last 14 days): nearest report first, each spot once with its newest
 * report, so older storms and repeat reports never crowd out the closest one.
 */
export function localSnowReports(
  reports: IemLsrSnowEvent[],
  place: { lat: number; lng: number },
  now = Date.now(),
): IemLsrSnowEvent[] {
  const near = reports.flatMap((report) => {
    const time = Date.parse(report.valid);
    if (!Number.isFinite(time) || time > now + 60 * 60 * 1000 || time < now - 14 * 86400000) return [];
    if (!Number.isFinite(report.lat) || !Number.isFinite(report.lon) || Math.abs(report.lat) > 90 || Math.abs(report.lon) > 180) return [];
    const distanceMi = milesBetween(place.lat, place.lng, report.lat, report.lon);
    if (distanceMi > LOCAL_SNOW_RADIUS_MI) return [];
    return [{ ...report, distanceMi: Math.round(distanceMi * 10) / 10 }];
  }).sort((a, b) => Date.parse(b.valid) - Date.parse(a.valid));
  if (near.length === 0) return [];
  const newest = Date.parse(near[0].valid);
  const spots = new Set<string>();
  return near
    .filter((report) => {
      const spot = `${report.lat.toFixed(2)}|${report.lon.toFixed(2)}`;
      if (newest - Date.parse(report.valid) > SAME_SNOWFALL_MS || spots.has(spot)) return false;
      spots.add(spot);
      return true;
    })
    .sort((a, b) => a.distanceMi - b.distanceMi || Date.parse(b.valid) - Date.parse(a.valid));
}
