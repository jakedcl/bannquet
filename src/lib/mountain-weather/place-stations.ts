import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import { stationDirectory, type StationEntry } from '@/lib/mountain-weather/station-directory';
import { stationLocation } from '@/lib/mountain-weather/station-locations';

/**
 * Which stations a place shows on its Live tab. A link between a place and a station is worked out from
 * where each one is (distance and elevation gap); it is never a claim that a station measures the place.
 *
 *   here      within 1 mi and 500 ft of the place ("On the summit", or "At this place" for a base or town)
 *   mountain  within 3 mi and 1,000 ft ("On this mountain")
 *   nearby    within 10 mi, any elevation ("Nearby", always with distance and how much higher or lower)
 *
 * A place with none of these gets only its nearest station, labeled as such.
 */
export type PlaceStationTier = 'here' | 'mountain' | 'nearby' | 'nearest';

export const TIER_RULES = {
  here: { miles: 1, feet: 500 },
  mountain: { miles: 3, feet: 1000 },
  nearby: { miles: 10, feet: Infinity },
} as const;

/** How many stations a place shows by default. */
export const PLACE_STATION_LIMIT = 3;

export type PlaceStationLink = {
  station: StationEntry;
  tier: PlaceStationTier;
  distanceMi: number;
  stationElevationFt: number | null;
  /** Place minus station: positive means the station is lower than the place. Null when either is unknown. */
  stationLowerByFt: number | null;
  /** The station's location was placed by hand. */
  approximate: boolean;
};

type PlacePoint = { lat: number; lon: number; elevationFt: number | null };

function tierFor(distanceMi: number, gapFt: number | null): Exclude<PlaceStationTier, 'nearest'> | null {
  for (const tier of ['here', 'mountain', 'nearby'] as const) {
    const rule = TIER_RULES[tier];
    if (distanceMi > rule.miles) continue;
    if (rule.feet === Infinity) return tier;
    if (gapFt !== null && Math.abs(gapFt) <= rule.feet) return tier;
  }
  return null;
}

const TIER_ORDER: Record<PlaceStationTier, number> = { here: 0, mountain: 1, nearby: 2, nearest: 3 };

/** Every located station ranked for a place: tier first, then distance. Cameras are left out (they are webcams). */
export function rankStationsForPlace(place: PlacePoint): PlaceStationLink[] {
  const links: PlaceStationLink[] = [];
  for (const station of stationDirectory()) {
    if (station.tag === 'Camera') continue;
    const loc = stationLocation(station.id);
    if (!loc) continue;
    const distanceMi = Math.round(milesBetween(place.lat, place.lon, loc.lat, loc.lon) * 10) / 10;
    const stationElevationFt = station.elevationFt ?? loc.elevationFt;
    const gap = place.elevationFt !== null && stationElevationFt !== null ? place.elevationFt - stationElevationFt : null;
    links.push({
      station,
      tier: tierFor(distanceMi, gap) ?? 'nearest',
      distanceMi,
      stationElevationFt,
      stationLowerByFt: gap,
      approximate: loc.approximate,
    });
  }
  return links.sort((a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier] || a.distanceMi - b.distanceMi);
}

/** What the Live tab shows: up to {@link PLACE_STATION_LIMIT} stations within 10 mi, or else the single nearest. */
export function stationsForPlace(place: PlacePoint, limit = PLACE_STATION_LIMIT): PlaceStationLink[] {
  const ranked = rankStationsForPlace(place);
  const near = ranked.filter((link) => link.tier !== 'nearest');
  return near.length > 0 ? near.slice(0, limit) : ranked.slice(0, 1);
}
