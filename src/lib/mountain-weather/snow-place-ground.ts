import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import type { MountainPlace } from '@/lib/mountain-weather/places';
import { RULES, type PlaceStationLink, type PlaceStations } from '@/lib/mountain-weather/place-stations';
import { distanceKmFromMi, STATION_DISTANCE_RULES } from '@/lib/mountain-weather/place-station-display';
import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import { coopPageUrl } from '@/lib/mountain-weather/readers/coop-observers';
import type { MesonetStation } from '@/lib/mountain-weather/readers/mesonet-mwo';
import type { NrcsScanReading } from '@/lib/mountain-weather/readers/nrcs-scan';
import type {
  MeasuredSnowBinding,
  MeasuredSnowReport,
  SnowGroundField,
  SnowGroundReading,
} from '@/lib/mountain-weather/snow-types';
import { formatColumnValue } from '@/lib/mountain-weather/station-columns';
import { snowInchesText } from '@/lib/mountain-weather/snow-amount-text';
import { findStation } from '@/lib/mountain-weather/station-directory';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { observationAgeMinutes } from '@/lib/mountain-weather/station-scalars';
import { isDroppedFor, isStaleFor } from '@/lib/mountain-weather/freshness-cutoffs';
import { elapsedText, stationPagePath } from '@/lib/mountain-weather/station-links';
import { findSnowDepthStationConfig } from '@/lib/mountain-weather/snow-depth-stations';

/*
 * The Snow tab's "On the ground" rows: one per physical station or observer, with only what it reported.
 * Nothing is estimated; numbers are shown as the source sent them. Stale cutoffs are the loaders' own
 * (measured-conditions.ts, snow-depth-readings.ts); the NOHRSC and SCAN fallbacks below read the same table
 * (freshness-cutoffs.ts): greyed when old, blank only past the drop cutoff.
 */

const SOURCE_DAY = 'source’s day';

function formatEt(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    timeZone: 'America/New_York',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Bannquet's station page, only when the station is in the directory (so the link never 404s). */
async function pageFor(stationId: string): Promise<string | null> {
  return (await findStation(stationId)) ? stationPagePath(stationId) : null;
}

function operatorForReading(reading: MeasuredStation): { operator: string; relay: string | null } {
  switch (reading.source) {
    case 'MWO':
      return { operator: 'Mount Washington Observatory', relay: null };
    case 'OBSERVER':
      return { operator: 'NWS cooperative observer', relay: 'IEM' };
    case 'NYSM':
      return { operator: 'New York State Mesonet', relay: null };
    case 'NOHRSC':
      return { operator: 'NOHRSC', relay: null };
    case 'COCORAHS':
      return { operator: 'CoCoRaHS volunteer', relay: 'NOHRSC' };
    case 'NRCS':
      return { operator: 'USDA NRCS SCAN', relay: null };
    case 'NWS_HYD':
      return { operator: 'NWS Burlington', relay: null };
    default:
      return { operator: reading.name, relay: null };
  }
}

function isManual(reading: MeasuredStation): boolean {
  return Boolean(reading.observer) || reading.source === 'COCORAHS';
}

function linksForMeta(stations: PlaceStations): PlaceStationLink[] {
  return [
    ...stations.atPlace,
    ...stations.observers,
    ...stations.snowDepthNear,
    ...(stations.closestInElevation ? [stations.closestInElevation] : []),
    ...(stations.nearest ? [stations.nearest] : []),
    ...stations.others,
  ];
}

async function linkMeta(
  stationId: string,
  stations: PlaceStations,
  place: MountainPlace,
): Promise<{ distanceMi: number; elevationDiffFt: number | null }> {
  const hit = linksForMeta(stations).find((l) => l.station.id === stationId);
  if (hit) {
    return {
      distanceMi: hit.distanceMi,
      elevationDiffFt: hit.stationLowerByFt !== null ? -hit.stationLowerByFt : null,
    };
  }
  const entry = await findStation(stationId);
  const loc = await stationLocation(stationId);
  if (!loc) return { distanceMi: 0, elevationDiffFt: null };
  const distanceMi = Math.round(milesBetween(place.lat, place.lng, loc.lat, loc.lon) * 10) / 10;
  const elev = entry?.elevationFt ?? loc.elevationFt;
  const elevationDiffFt = elev != null && place.elevationFt != null ? elev - place.elevationFt : null;
  return { distanceMi, elevationDiffFt };
}

/** Snow depth, new snow, season snowfall and (observers only) precipitation, exactly as reported. */
export function fieldsFromMeasured(reading: MeasuredStation, mesonet?: MesonetStation): SnowGroundField[] {
  const fields: SnowGroundField[] = [];
  if (reading.snowDepthIn != null) {
    fields.push({ label: 'Snow depth', value: snowInchesText(reading.snowDepthIn), element: 'snowdepth' });
  }
  const dayCol = reading.columns?.snowfallDay;
  if (dayCol !== undefined && dayCol !== null) {
    fields.push({ label: 'New snow', value: dayCol > 0 && dayCol < 0.1 ? 'Trace' : `${formatColumnValue('snowfallDay', dayCol)} in`, element: 'snowfall', sub: SOURCE_DAY });
  }
  if (mesonet?.snowfallDayIn != null && !fields.some((f) => f.element === 'snowfall')) {
    fields.push({ label: 'New snow', value: `${mesonet.snowfallDayIn} in`, element: 'snowfall', sub: SOURCE_DAY });
  }
  if (mesonet?.snowfallSeasonIn != null) {
    fields.push({ label: 'Season snowfall', value: `${mesonet.snowfallSeasonIn} in`, element: 'snowfall', sub: 'as the station counts it' });
  }
  // Precipitation only for once-a-day reports: a sensor's running total has no common start, so it stays on the Live tab.
  const precip = reading.columns?.precipDay;
  if (isManual(reading) && precip !== undefined && precip !== null) {
    fields.push({ label: 'Precipitation', value: `${formatColumnValue('precipDay', precip)} in`, element: 'precip', sub: SOURCE_DAY });
  }
  return fields;
}

async function rowFromReading(
  reading: MeasuredStation,
  meta: { distanceMi: number; elevationDiffFt: number | null },
  fields: SnowGroundField[],
  keyPrefix: string,
): Promise<SnowGroundReading> {
  const { operator, relay } = operatorForReading(reading);
  const entry = await findStation(reading.stationId);
  return {
    stationId: reading.stationId,
    name: reading.name.replace(/\s*\(observer\)\s*$/i, ''),
    operator,
    relay,
    kind: isManual(reading) ? 'manual' : 'measured',
    distanceMi: meta.distanceMi,
    elevationFt: reading.elevationFt,
    elevationDiffFt: meta.elevationDiffFt,
    observedAt: reading.observedAt,
    observedAtEt: formatEt(reading.observedAt),
    ageMinutes: reading.ageMinutes ?? observationAgeMinutes(reading.observedAt),
    stale: reading.stale,
    source: reading.source,
    fields,
    href: await pageFor(reading.stationId),
    sourceHref:
      reading.source === 'OBSERVER' && entry?.coop ? coopPageUrl(entry.coop.network, entry.coop.id) : reading.sourceUrl ?? null,
    dedupeKey: `${keyPrefix}:${reading.stationId}`,
  };
}

const SNOW_SENSOR_SOURCES = new Set(['MWO', 'NYSM']);

/** Mesonet stations within the list distance that the Live tab only links to: they may be the closest snow sensor. */
export function nearbySnowSensorIds(stations: PlaceStations): string[] {
  return stations.others.filter((link) => SNOW_SENSOR_SOURCES.has(link.station.source)).map((link) => link.station.id);
}

/**
 * Rows for the stations the Live tab already matches to this place: stations at it, the two picks, snow-table
 * stations within 10 mi, and observers. Sensor stations appear only when they report snow; observers always
 * appear, so a quiet observer still shows when it last reported.
 */
export async function snowGroundFromLive(
  place: MountainPlace,
  stations: PlaceStations,
  readings: Record<string, MeasuredStation>,
  mesonetById: Map<string, MesonetStation>,
): Promise<SnowGroundReading[]> {
  const ids = new Set([
    ...stations.atPlace.map((s) => s.station.id),
    ...stations.snowDepthNear.map((s) => s.station.id),
    ...(stations.closestInElevation ? [stations.closestInElevation.station.id] : []),
    ...(stations.nearest ? [stations.nearest.station.id] : []),
    ...nearbySnowSensorIds(stations),
  ]);
  const out: SnowGroundReading[] = [];
  for (const stationId of ids) {
    const reading = readings[stationId];
    if (!reading) continue;
    const fields = fieldsFromMeasured(reading, mesonetById.get(stationId));
    if (!fields.length && !stations.snowDepthNear.some((s) => s.station.id === stationId)) continue;
    out.push(await rowFromReading(reading, await linkMeta(stationId, stations, place), fields, 'live'));
  }
  for (const link of stations.observers) {
    const reading = readings[link.station.id];
    const meta = { distanceMi: link.distanceMi, elevationDiffFt: link.stationLowerByFt !== null ? -link.stationLowerByFt : null };
    if (reading) {
      out.push(await rowFromReading(reading, meta, fieldsFromMeasured(reading), 'live'));
      continue;
    }
    const entry = await findStation(link.station.id);
    out.push({
      stationId: link.station.id,
      name: link.station.name.replace(/\s*\(observer\)\s*$/i, ''),
      operator: 'NWS cooperative observer',
      relay: 'IEM',
      kind: 'manual',
      distanceMi: link.distanceMi,
      elevationFt: link.stationElevationFt,
      elevationDiffFt: meta.elevationDiffFt,
      observedAt: null,
      observedAtEt: null,
      ageMinutes: null,
      stale: true,
      source: 'OBSERVER',
      fields: [],
      href: await pageFor(link.station.id),
      sourceHref: entry?.coop ? coopPageUrl(entry.coop.network, entry.coop.id) : null,
      dedupeKey: `live:${link.station.id}`,
    });
  }
  return out;
}

/** Rows for this place's snow bindings (snow-measured-bindings.json) that the station loader read. */
export async function snowGroundFromBindings(
  place: MountainPlace,
  stations: PlaceStations,
  bindings: MeasuredSnowBinding[],
  readings: Record<string, MeasuredStation>,
  skipIds: Set<string>,
): Promise<SnowGroundReading[]> {
  const out: SnowGroundReading[] = [];
  for (const binding of bindings) {
    if (skipIds.has(binding.stationId)) continue;
    if (!findSnowDepthStationConfig(binding.stationId)) continue;
    const reading = readings[binding.stationId];
    if (!reading) continue;
    const meta = await linkMeta(binding.stationId, stations, place);
    const row = await rowFromReading(
      reading,
      { distanceMi: binding.distanceMi ?? meta.distanceMi, elevationDiffFt: binding.elevationDiffFt ?? meta.elevationDiffFt },
      fieldsFromMeasured(reading),
      'bind',
    );
    out.push({ ...row, elevationFt: reading.elevationFt ?? binding.stationElevationFt });
  }
  return out;
}

/** Bound NOHRSC / CoCoRaHS stations the loader did not return (for example when the NOHRSC table is down). */
export async function snowGroundFromNohrsc(measured: MeasuredSnowReport[], now = Date.now()): Promise<SnowGroundReading[]> {
  return Promise.all(measured.map(async (row) => {
    const b = row.binding;
    const reportMs = row.reportTimeUtc ? Date.parse(row.reportTimeUtc) : NaN;
    const age = Number.isFinite(reportMs) ? observationAgeMinutes(row.reportTimeUtc, now) : null;
    const cocorahs = b.source === 'COCORAHS';
    const stale = isStaleFor(cocorahs ? 'COCORAHS' : 'NOHRSC', age);
    const value = isDroppedFor(cocorahs ? 'COCORAHS' : 'NOHRSC', age) ? null : row.value;
    const fields: SnowGroundField[] =
      value === null ? [] : [{ label: 'Snow depth', value: row.element === 'snowdepth' ? snowInchesText(value) : `${row.valueDisplay} in`, element: row.element }];
    return {
      stationId: b.stationId,
      name: b.stationName,
      operator: cocorahs ? 'CoCoRaHS volunteer' : b.network,
      relay: cocorahs ? 'NOHRSC' : null,
      kind: cocorahs ? 'manual' : 'measured',
      distanceMi: b.distanceMi,
      elevationFt: b.stationElevationFt,
      elevationDiffFt: b.elevationDiffFt,
      observedAt: row.reportTimeUtc,
      observedAtEt: row.reportTimeEt,
      ageMinutes: age,
      stale,
      source: cocorahs ? 'COCORAHS' : 'NOHRSC',
      fields,
      href: await pageFor(b.stationId),
      sourceHref: null,
      dedupeKey: `nohrsc:${b.stationId}`,
    };
  }));
}

/** NRCS SCAN sites within 40 mi that the station loader did not return. */
export async function snowGroundFromScan(place: MountainPlace, scan: NrcsScanReading[]): Promise<SnowGroundReading[]> {
  return Promise.all(scan.map(async (row) => {
    const distanceMi = Math.round(milesBetween(place.lat, place.lng, row.config.lat, row.config.lon) * 10) / 10;
    const elevationDiffFt = place.elevationFt != null ? row.config.elevationFt - place.elevationFt : null;
    const age = observationAgeMinutes(row.observedAt);
    const fields: SnowGroundField[] =
      row.snowDepthIn === null || isDroppedFor('NRCS', age)
        ? []
        : [{ label: 'Snow depth', value: snowInchesText(row.snowDepthIn), element: 'snowdepth' }];
    const id = `SCAN-${row.config.sitenum}`;
    return {
      stationId: id,
      name: `${row.config.name} SCAN #${row.config.sitenum}`,
      operator: 'USDA NRCS SCAN',
      relay: null,
      kind: 'measured',
      distanceMi,
      elevationFt: row.config.elevationFt,
      elevationDiffFt,
      observedAt: row.observedAt,
      observedAtEt: formatEt(row.observedAt),
      ageMinutes: age,
      stale: isStaleFor('NRCS', age),
      source: 'NRCS',
      fields,
      href: await pageFor(id),
      sourceHref: row.config.siteUrl ?? null,
      dedupeKey: `scan:${row.config.sitenum}`,
    };
  }));
}

/** One row per station: the first source to name a station wins (Live matches first, then bindings, then fallbacks). */
export function dedupeSnowGround(rows: SnowGroundReading[]): SnowGroundReading[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    const key = row.stationId.toUpperCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export type SnowGroundGroups = {
  /** Instruments that reported snow, nearest first. */
  measured: SnowGroundReading[];
  /** People who measure once a day (observers, CoCoRaHS) with something in their report, nearest first. */
  manual: SnowGroundReading[];
  /** Stations and observers with nothing recent to show, nearest first. */
  quiet: SnowGroundReading[];
};

export function compareSnowGroundRelevance(a: SnowGroundReading, b: SnowGroundReading): number {
  const byDist = a.distanceMi - b.distanceMi;
  if (Math.abs(byDist) > 0.05) return byDist;
  const gapA = Math.abs(a.elevationDiffFt ?? Infinity);
  const gapB = Math.abs(b.elevationDiffFt ?? Infinity);
  if (gapA !== gapB) return gapA - gapB;
  return a.name.localeCompare(b.name);
}

/** Stations with snow readings, nearest and closest in elevation first (measured and manual together). */
export function sortedSnowGroundReporting(rows: SnowGroundReading[]): SnowGroundReading[] {
  return rows.filter((r) => r.fields.length > 0).sort(compareSnowGroundRelevance);
}

/** Snow on the ground changes slowly: a sensor read this recently still counts, though it is old for wind or temperature. */
const HEADER_DEPTH_MAX_AGE_MIN = 180;

/**
 * Top station for the Snow tab header depth readout: the nearest with a usable report. "Stale" is per source (30 minutes
 * for a mesonet, over a day for an observer), so on its own it would pass over a close sensor for a far daily report.
 */
export function bestSnowGroundForHeader(rows: SnowGroundReading[]): SnowGroundReading | null {
  const reporting = sortedSnowGroundReporting(rows);
  const usable = (r: SnowGroundReading) => !r.stale || (r.ageMinutes != null && r.ageMinutes <= HEADER_DEPTH_MAX_AGE_MIN);
  return reporting.find(usable) ?? reporting[0] ?? null;
}

/** Crisp ages for the Snow tab (`25m ago`, `8h ago`, `1d ago`) — never bare `492m` next to inches. */
export function formatSnowAgeAgo(minutes: number | null): string | null {
  if (minutes == null) return null;
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}

/** Compact meta for Snow measured rows, e.g. `2.7 mi · 2,454 ft (-3,834 ft) · Manual`. */
export function snowRowCompactMeta(
  row: Pick<SnowGroundReading, 'distanceMi' | 'elevationFt' | 'elevationDiffFt' | 'kind'>,
): string {
  const mi =
    row.distanceMi < 0.1 ? '0 mi' : `${row.distanceMi % 1 === 0 ? row.distanceMi : row.distanceMi.toFixed(1)} mi`;
  const parts: string[] = [mi];
  const diff = row.elevationDiffFt;
  if (row.elevationFt != null) {
    if (diff !== null && Math.abs(diff) >= 100) {
      const signed =
        diff < 0
          ? `-${Math.abs(Math.round(diff)).toLocaleString('en-US')}`
          : `+${Math.round(diff).toLocaleString('en-US')}`;
      parts.push(`${row.elevationFt.toLocaleString('en-US')} ft (${signed} ft)`);
    } else {
      parts.push(`${row.elevationFt.toLocaleString('en-US')} ft`);
    }
  }
  parts.push(row.kind === 'manual' ? 'Manual' : 'Measured');
  if (distanceKmFromMi(row.distanceMi) > STATION_DISTANCE_RULES.farKm) parts.push('distant');
  return parts.join(' · ');
}

/** Inline snow readings, e.g. `10 in snow depth · 0.0 in new · 0.00 in precip`. */
export function snowGroundReadingLine(row: SnowGroundReading): string {
  return row.fields
    .map((f) => {
      const label = f.label.toLowerCase();
      if (label === 'snow depth') return `${f.value} snow depth`;
      if (label === 'new snow') return `${f.value} new`;
      if (label === 'precipitation') return `${f.value} precip`;
      if (label === 'season snowfall') return `${f.value} season snow`;
      return `${f.value} ${label}`;
    })
    .join(' · ');
}

export function groupSnowGround(rows: SnowGroundReading[]): SnowGroundGroups {
  const byDistance = (a: SnowGroundReading, b: SnowGroundReading) => a.distanceMi - b.distanceMi || a.name.localeCompare(b.name);
  const reporting = rows.filter((r) => r.fields.length > 0);
  return {
    measured: reporting.filter((r) => r.kind === 'measured').sort(byDistance),
    manual: reporting.filter((r) => r.kind === 'manual').sort(byDistance),
    quiet: rows.filter((r) => r.fields.length === 0).sort(byDistance),
  };
}

/**
 * "4.2 km (2.6 mi) from this summit · 1,877 ft at station · 3,280 ft lower than this summit", the same wording as
 * the Live tab's cards (place-station-display.ts). "Right here" within 0.1 mi.
 */
export function snowPlacementLine(row: Pick<SnowGroundReading, 'distanceMi' | 'elevationFt' | 'elevationDiffFt'>, place: { isBase?: boolean }): string {
  const here = place.isBase ? 'this place' : 'this summit';
  const parts: string[] = [];
  parts.push(row.distanceMi < 0.1 ? 'Right here' : `${distanceKmFromMi(row.distanceMi)} km (${row.distanceMi} mi) from ${here}`);
  if (row.elevationFt != null) parts.push(`${row.elevationFt.toLocaleString('en-US')} ft at station`);
  const diff = row.elevationDiffFt;
  if (diff !== null && Math.abs(diff) >= 100) {
    parts.push(`${Math.abs(diff).toLocaleString('en-US')} ft ${diff < 0 ? 'lower' : 'higher'} than ${here}`);
  } else if (diff !== null) parts.push(`about level with ${here}`);
  if (distanceKmFromMi(row.distanceMi) > STATION_DISTANCE_RULES.farKm) parts.push('distant — not a local reading');
  const atPlace = row.distanceMi <= RULES.atPlace.miles && diff !== null && Math.abs(diff) <= RULES.atPlace.feet;
  if (!atPlace && diff !== null && Math.abs(diff) > STATION_DISTANCE_RULES.largeElevationGapFt) parts.push('large elevation gap');
  return parts.join(' · ');
}

/** Why a quiet row has no numbers: no report, an old report, or a current report without snow or precipitation. */
export function quietReason(row: Pick<SnowGroundReading, 'ageMinutes' | 'stale'>): string {
  if (row.ageMinutes === null) return 'No report lately';
  if (row.stale) return `No recent report (last one ${elapsedText(row.ageMinutes)} ago)`;
  return `Latest report (${elapsedText(row.ageMinutes)} ago) has no snow or precipitation`;
}
