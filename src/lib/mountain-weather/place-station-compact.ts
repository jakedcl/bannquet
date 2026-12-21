import type { PlaceStationLink } from '@/lib/mountain-weather/place-stations';

/** Compact distance + elevation tag for smart station cards, e.g. `0.4 mi · -180 ft`. */
export function stationCompactTag(link: PlaceStationLink): string {
  const mi =
    link.distanceMi < 0.1 ? '0 mi' : `${link.distanceMi % 1 === 0 ? link.distanceMi : link.distanceMi.toFixed(1)} mi`;
  const gap = link.stationLowerByFt;
  if (gap === null || Math.abs(gap) < 100) return mi;
  const ft = gap > 0 ? `-${Math.round(gap)} ft` : `+${Math.round(Math.abs(gap))} ft`;
  return `${mi} · ${ft}`;
}