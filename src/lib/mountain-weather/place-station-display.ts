import type { PlaceStationLink } from '@/lib/mountain-weather/place-stations';

/** Flags and labels for how far a station is from the place pin on Live tab cards. */
export const STATION_DISTANCE_RULES = {
  /** Straight-line surface distance above this is labeled as distant (not a local reading). */
  farKm: 15,
  /** Vertical gap above this, when the station is not at the place, gets an elevation-gap flag. */
  largeElevationGapFt: 1500,
  /** When two stations qualify for the elevation pick, gaps within this many feet are "similar" and distance breaks the tie. */
  elevationGapTieFt: 50,
} as const;

export function distanceKmFromMi(mi: number): number {
  return Math.round(mi * 1.609344 * 10) / 10;
}

export type StationDistanceFlags = {
  farFromPlace: boolean;
  largeElevationGap: boolean;
};

export function stationDistanceFlags(link: PlaceStationLink): StationDistanceFlags {
  return {
    farFromPlace: distanceKmFromMi(link.distanceMi) > STATION_DISTANCE_RULES.farKm,
    largeElevationGap:
      !link.atPlace &&
      link.stationLowerByFt !== null &&
      Math.abs(link.stationLowerByFt) > STATION_DISTANCE_RULES.largeElevationGapFt,
  };
}

type PlaceLabel = { isBase?: boolean };

/**
 * Human line for placement on Live tab: great-circle km/mi from the place coordinates to the station pin,
 * then elevation context and distance flags.
 */
export function stationPlacementLine(link: PlaceStationLink, place: PlaceLabel): string {
  const here = place.isBase ? 'this place' : 'this summit';
  const parts: string[] = [];
  if (link.distanceMi < 0.1) {
    parts.push('Right here');
  } else {
    const km = distanceKmFromMi(link.distanceMi);
    parts.push(`${km} km (${link.distanceMi} mi) from ${here}`);
  }
  if (link.stationElevationFt !== null) parts.push(`${link.stationElevationFt.toLocaleString('en-US')} ft at station`);
  const gap = link.stationLowerByFt;
  if (gap !== null && Math.abs(gap) >= 100) {
    parts.push(`${Math.abs(gap).toLocaleString('en-US')} ft ${gap > 0 ? 'lower' : 'higher'} than ${here}`);
  } else if (gap !== null) parts.push(`about level with ${here}`);
  const flags = stationDistanceFlags(link);
  if (flags.farFromPlace) parts.push('distant — not a local reading');
  if (flags.largeElevationGap) parts.push('large elevation gap');
  if (link.approximate) parts.push('location approximate');
  return parts.join(' · ');
}