import { canonicalStationId } from '@/lib/mountain-weather/coop-nohrsc-merge';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import type { PlaceStationLink } from '@/lib/mountain-weather/place-stations';
import type { PlaceLiveData } from '@/lib/mountain-weather/read-place-live';
import type { SnowGroundReading } from '@/lib/mountain-weather/snow-types';
import {
  observerPlaceCardHeadline,
  observerPlaceCardReadings,
  stationCardHero,
} from '@/lib/mountain-weather/station-smart-card';

/** A late report this recent still says more about the place than a fresh one from much farther away. */
const RECENT_MINUTES = 3 * 60;
/** 250 ft of height counts as one mile of distance, capped so a valley station is not treated as another region. */
const ELEVATION_FT_PER_MILE = 250;
const ELEVATION_MILES_CAP = 20;
const UNKNOWN_ELEVATION_GAP_FT = 1500;

export type UnifiedStationIcon = 'station' | 'snow' | 'observer';

export type UnifiedPlaceStation = {
  stationId: string;
  link: PlaceStationLink | null;
  snow: SnowGroundReading | null;
  reading: MeasuredStation | undefined;
  isObserver: boolean;
};

/** Collect every place station link (live picks, nearby, observers, snow-depth nearby). */
export function collectPlaceStationLinks(data: PlaceLiveData): {
  noStation: boolean;
  atPlaceSilent: boolean;
  fallbackPicks: PlaceStationLink[];
  primaryCards: PlaceStationLink[];
  allOthers: PlaceStationLink[];
  observers: PlaceStationLink[];
} {
  const { atPlace, closestInElevation, nearest, observers, snowDepthNear, others, fallback } = data.stations;
  const pushPicks = (into: PlaceStationLink[], ce: PlaceStationLink | null, n: PlaceStationLink | null) => {
    if (ce) into.push(ce);
    if (n && n.station.id !== ce?.station.id) into.push(n);
  };
  const picks: PlaceStationLink[] = [];
  if (atPlace.length > 0) picks.push(...atPlace);
  else pushPicks(picks, closestInElevation, nearest);
  const atPlaceSilent =
    atPlace.length > 0 && atPlace.every((link) => !data.readings[link.station.id] || data.readings[link.station.id].fromStore);
  const fallbackPicks: PlaceStationLink[] = [];
  if (atPlaceSilent && fallback) pushPicks(fallbackPicks, fallback.closestInElevation, fallback.nearest);
  const fallbackIds = new Set(fallbackPicks.map((p) => p.station.id));
  const listed = others.filter((link) => !fallbackIds.has(link.station.id));
  const unusedFallback =
    fallback && !atPlaceSilent
      ? [fallback.closestInElevation, fallback.nearest].filter((l): l is PlaceStationLink => l !== null)
      : [];
  const allOthers = [...unusedFallback, ...listed].sort((a, b) => a.distanceMi - b.distanceMi);
  const noStation = atPlace.length === 0 && picks.length === 0;
  const primaryCards = [...picks, ...fallbackPicks];

  const linkById = new Map<string, PlaceStationLink>();
  const addLink = (link: PlaceStationLink) => {
    if (!linkById.has(link.station.id)) linkById.set(link.station.id, link);
  };
  for (const link of primaryCards) addLink(link);
  for (const link of allOthers) addLink(link);
  for (const link of observers) addLink(link);
  for (const link of snowDepthNear) addLink(link);

  return {
    noStation,
    atPlaceSilent,
    fallbackPicks,
    primaryCards,
    allOthers: [...linkById.values()].filter(
      (l) => !primaryCards.some((p) => p.station.id === l.station.id) && !observers.some((o) => o.station.id === l.station.id),
    ),
    observers,
  };
}

function richerSnow(a: SnowGroundReading | null, b: SnowGroundReading): SnowGroundReading {
  if (!a) return b;
  if (b.fields.length > a.fields.length) return b;
  if (b.fields.length < a.fields.length) return a;
  if (a.stale && !b.stale) return b;
  return a;
}

function hasLiveWeatherReading(reading: MeasuredStation | undefined): boolean {
  if (!reading || reading.fromStore) return false;
  const hero = stationCardHero(reading);
  return hero.kind !== 'empty';
}

export function observerHasRecentReport(reading: MeasuredStation | undefined): boolean {
  if (!reading) return false;
  const headline = observerPlaceCardHeadline(reading);
  const metrics = observerPlaceCardReadings(reading);
  return headline.length > 0 || metrics.length > 0;
}

function activityRank(row: UnifiedPlaceStation): number {
  if (row.isObserver) {
    if (observerHasRecentReport(row.reading)) return row.reading?.stale ? 15 : 0;
    if (row.snow?.fields.length) return row.snow.stale ? 30 : 10;
    return 100;
  }
  const { reading, snow } = row;
  if (reading?.fromStore) return 55;
  if (reading && reading.observedAt && !reading.stale) return 0;
  if (reading?.stale && reading.ageMinutes != null && reading.ageMinutes <= RECENT_MINUTES) return 5;
  if (reading?.stale) return 25;
  if (snow?.fields.length && !snow.stale) return 10;
  if (snow?.fields.length) return 30;
  if (!reading && (!snow || snow.fields.length === 0)) return 95;
  if (hasLiveWeatherReading(reading)) return 5;
  return 50;
}

function distanceMi(row: UnifiedPlaceStation): number {
  return row.link?.distanceMi ?? row.snow?.distanceMi ?? 999;
}

function elevationGapFt(row: UnifiedPlaceStation): number {
  if (row.link?.stationLowerByFt != null) return Math.abs(row.link.stationLowerByFt);
  if (row.snow?.elevationDiffFt != null) return Math.abs(row.snow.elevationDiffFt);
  return UNKNOWN_ELEVATION_GAP_FT;
}

/** How well this station stands in for the place: miles away, plus height gap. Lower is closer. */
export function stationCloseness(row: UnifiedPlaceStation): number {
  return distanceMi(row) + Math.min(elevationGapFt(row) / ELEVATION_FT_PER_MILE, ELEVATION_MILES_CAP);
}

/**
 * Extra miles added for a weaker reading. A late nearby instrument still beats a fresh far one;
 * a daily observer or snow table sits a little behind a live sensor at the same fit.
 */
export function stationReliabilityPenalty(row: UnifiedPlaceStation): number {
  const { reading, snow } = row;
  if (reading?.fromStore) return 12;
  if (row.isObserver) {
    if (observerHasRecentReport(reading) && !reading?.stale) return 3;
    if (snow?.fields.length && !snow.stale) return 3;
    if (observerHasRecentReport(reading) || snow?.fields.length) return 10;
    return 20;
  }
  if (reading && reading.observedAt && !reading.stale) return 0;
  if (reading?.stale && reading.ageMinutes != null && reading.ageMinutes <= RECENT_MINUTES) return 2;
  if (snow?.fields.length && !snow.stale) return 3;
  if (reading?.stale) return 8;
  if (snow?.fields.length) return 10;
  if (hasLiveWeatherReading(reading)) return 2;
  return 20;
}

/** Lower is a better card for this place: close and current first. */
export function stationPlaceFit(row: UnifiedPlaceStation): number {
  return stationCloseness(row) + stationReliabilityPenalty(row);
}

export function unifiedStationIcon(row: UnifiedPlaceStation): UnifiedStationIcon {
  if (row.isObserver) return 'observer';
  if (row.snow?.kind === 'manual' && !hasLiveWeatherReading(row.reading)) return 'observer';
  if (!hasLiveWeatherReading(row.reading) && row.snow) return 'snow';
  return 'station';
}

export function buildUnifiedPlaceStations(
  data: PlaceLiveData,
  snowGroundRows: SnowGroundReading[] | null | undefined,
): UnifiedPlaceStation[] {
  const collected = collectPlaceStationLinks(data);
  const observerIds = new Set(collected.observers.map((o) => canonicalStationId(o.station.id)));
  const byId = new Map<string, UnifiedPlaceStation>();

  const ensureRow = (id: string): UnifiedPlaceStation => {
    const stationId = canonicalStationId(id);
    const existing = byId.get(stationId);
    if (existing) return existing;
    const row: UnifiedPlaceStation = {
      stationId,
      link: null,
      snow: null,
      reading: data.readings[stationId],
      isObserver: observerIds.has(stationId),
    };
    byId.set(stationId, row);
    return row;
  };

  const ensureLink = (link: PlaceStationLink) => {
    const row = ensureRow(link.station.id);
    if (!row.link || (row.link.station.id !== row.stationId && link.station.id === row.stationId)) row.link = link;
  };

  for (const link of collected.primaryCards) ensureLink(link);
  for (const link of collected.allOthers) ensureLink(link);
  for (const link of collected.observers) ensureLink(link);
  for (const link of data.stations.snowDepthNear) ensureLink(link);

  for (const snow of snowGroundRows ?? []) {
    const row = ensureRow(snow.stationId);
    row.snow = richerSnow(row.snow, snow);
    if (snow.stationId !== row.stationId) row.isObserver = true;
    if (snow.kind === 'manual') row.isObserver = true;
  }

  return [...byId.values()].sort((a, b) => {
    const quiet = Number(activityRank(a) >= 95) - Number(activityRank(b) >= 95);
    if (quiet !== 0) return quiet;
    const fit = stationPlaceFit(a) - stationPlaceFit(b);
    if (fit !== 0) return fit;
    return distanceMi(a) - distanceMi(b) || a.stationId.localeCompare(b.stationId);
  });
}

/** Snow depth can come through both the live station and the snow listing. */
export function additionalSnowMetrics(
  snow: SnowGroundReading,
  shown: { label: string }[],
  hasSnowDepth: boolean,
): { label: string; value: string }[] {
  const seen = new Set(shown.map((m) => m.label.toLowerCase()));
  return snow.fields.filter((field) => {
    if (field.element === 'snowdepth' && hasSnowDepth) return false;
    const key = field.label.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map(({ label, value }) => ({ label, value }));
}
