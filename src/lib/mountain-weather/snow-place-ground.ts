import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import type { MountainPlace } from '@/lib/mountain-weather/places';
import type { PlaceStationLink, PlaceStations } from '@/lib/mountain-weather/place-stations';
import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import { coopPageUrl } from '@/lib/mountain-weather/readers/coop-observers';
import type { MesonetStation } from '@/lib/mountain-weather/readers/mesonet-mwo';
import type { NrcsScanReading } from '@/lib/mountain-weather/readers/nrcs-scan';
import type {
  MeasuredSnowReport,
  SnowGroundField,
  SnowGroundReading,
} from '@/lib/mountain-weather/snow-types';
import { findStation } from '@/lib/mountain-weather/station-directory';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { observationAgeMinutes } from '@/lib/mountain-weather/station-scalars';
import { stationPagePath } from '@/lib/mountain-weather/station-links';
import type { MeasuredSnowBinding } from '@/lib/mountain-weather/snow-types';
import { findSnowDepthStationConfig } from '@/lib/mountain-weather/snow-depth-stations';

const OBSERVER_STALE_MS = 36 * 60 * 60 * 1000;
const NOHRSC_STALE_MS = 8 * 24 * 60 * 60 * 1000;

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

function operatorForReading(reading: MeasuredStation): { operator: string; relay: string | null } {
  switch (reading.source) {
    case 'MWO':
      return { operator: 'Mount Washington Observatory', relay: null };
    case 'OBSERVER':
      return { operator: reading.name.replace(/\s*\(observer\)\s*$/i, ''), relay: 'IEM (relay)' };
    case 'NYSM':
      return { operator: 'New York State Mesonet', relay: null };
    case 'NOHRSC':
      return { operator: 'NOHRSC', relay: null };
    case 'COCORAHS':
      return { operator: 'CoCoRaHS', relay: null };
    case 'NRCS':
      return { operator: 'USDA NRCS SCAN', relay: null };
    case 'NWS_HYD':
      return { operator: 'NWS Burlington', relay: null };
    default:
      return { operator: reading.name, relay: null };
  }
}

function linksForMeta(stations: PlaceStations): PlaceStationLink[] {
  return [
    ...stations.atPlace,
    ...stations.observers,
    ...(stations.closestInElevation ? [stations.closestInElevation] : []),
    ...(stations.nearest ? [stations.nearest] : []),
    ...stations.others,
  ];
}

function linkMeta(
  stationId: string,
  stations: PlaceStations,
  place: MountainPlace,
): { distanceMi: number; elevationDiffFt: number | null } {
  const hit = linksForMeta(stations).find((l) => l.station.id === stationId);
  if (hit) {
    return {
      distanceMi: hit.distanceMi,
      elevationDiffFt: hit.stationLowerByFt !== null ? -hit.stationLowerByFt : null,
    };
  }
  const entry = findStation(stationId);
  const loc = stationLocation(stationId);
  if (!loc) return { distanceMi: 0, elevationDiffFt: null };
  const distanceMi = Math.round(milesBetween(place.lat, place.lon, loc.lat, loc.lon) * 10) / 10;
  const elev = entry?.elevationFt ?? loc.elevationFt;
  const elevationDiffFt = elev != null && place.elevationFt != null ? elev - place.elevationFt : null;
  return { distanceMi, elevationDiffFt };
}

function hasSnowSignal(reading: MeasuredStation, mesonet?: MesonetStation): boolean {
  if (reading.snowDepthIn != null) return true;
  if (reading.columns?.snowfallDay != null) return true;
  if (mesonet?.snowfallDayIn != null || mesonet?.snowfallSeasonIn != null) return true;
  return Boolean(reading.observer);
}

function fieldsFromMeasured(reading: MeasuredStation, mesonet?: MesonetStation): SnowGroundField[] {
  const fields: SnowGroundField[] = [];
  if (reading.snowDepthIn != null) {
    fields.push({ label: 'Snow on the ground', value: `${reading.snowDepthIn} in`, element: 'snowdepth' });
  }
  const dayCol = reading.columns?.snowfallDay;
  if (dayCol !== undefined && dayCol !== null) {
    fields.push({ label: 'New snow (source day)', value: `${dayCol} in`, element: 'snowfall' });
  }
  if (mesonet?.snowfallDayIn != null && !fields.some((f) => f.element === 'snowfall')) {
    fields.push({ label: 'New snow (source day)', value: `${mesonet.snowfallDayIn} in`, element: 'snowfall' });
  }
  if (mesonet?.snowfallSeasonIn != null) {
    fields.push({ label: 'Season snowfall total', value: `${mesonet.snowfallSeasonIn} in`, element: 'snowfall' });
  }
  return fields;
}

export function snowGroundFromLive(
  place: MountainPlace,
  stations: PlaceStations,
  readings: Record<string, MeasuredStation>,
  mesonetById: Map<string, MesonetStation>,
): SnowGroundReading[] {
  const ids = new Set([
    ...stations.atPlace.map((s) => s.station.id),
    ...stations.observers.map((s) => s.station.id),
    ...stations.snowDepthNear.map((s) => s.station.id),
    ...(stations.closestInElevation ? [stations.closestInElevation.station.id] : []),
    ...(stations.nearest ? [stations.nearest.station.id] : []),
  ]);
  const out: SnowGroundReading[] = [];
  for (const stationId of ids) {
    const reading = readings[stationId];
    if (!reading) continue;
    const mesonet = mesonetById.get(stationId);
    if (!hasSnowSignal(reading, mesonet)) continue;
    const { operator, relay } = operatorForReading(reading);
    const { distanceMi, elevationDiffFt } = linkMeta(stationId, stations, place);
    const kind = reading.observer ? 'manual' : 'measured';
    const fields = fieldsFromMeasured(reading, mesonet);
    if (!fields.length) continue;
    const entry = findStation(stationId);
    const href =
      reading.source === 'OBSERVER' && entry?.coop
        ? coopPageUrl(entry.coop.network, entry.coop.id)
        : stationPagePath(stationId);
    out.push({
      stationId,
      name: reading.name,
      operator,
      relay,
      kind,
      distanceMi,
      elevationFt: reading.elevationFt,
      elevationDiffFt,
      observedAt: reading.observedAt,
      observedAtEt: formatEt(reading.observedAt),
      ageMinutes: reading.ageMinutes ?? observationAgeMinutes(reading.observedAt),
      stale: reading.stale,
      source: reading.source,
      fields,
      href,
      dedupeKey: `live:${stationId}:${reading.observedAt ?? 'na'}`,
    });
  }
  return out;
}

export function snowGroundFromBindings(
  place: MountainPlace,
  stations: PlaceStations,
  bindings: MeasuredSnowBinding[],
  readings: Record<string, MeasuredStation>,
  skipIds: Set<string>,
): SnowGroundReading[] {
  const out: SnowGroundReading[] = [];
  for (const binding of bindings) {
    if (skipIds.has(binding.stationId)) continue;
    if (!findSnowDepthStationConfig(binding.stationId)) continue;
    const reading = readings[binding.stationId];
    if (!reading) continue;
    if (!hasSnowSignal(reading, undefined)) continue;
    const fields = fieldsFromMeasured(reading, undefined);
    if (!fields.length) continue;
    const { operator, relay } = operatorForReading(reading);
    const { distanceMi, elevationDiffFt } = linkMeta(binding.stationId, stations, place);
    const kind = reading.source === 'COCORAHS' || reading.observer ? 'manual' : 'measured';
    out.push({
      stationId: binding.stationId,
      name: reading.name,
      operator,
      relay,
      kind,
      distanceMi: binding.distanceMi ?? distanceMi,
      elevationFt: reading.elevationFt ?? binding.stationElevationFt,
      elevationDiffFt: binding.elevationDiffFt ?? elevationDiffFt,
      observedAt: reading.observedAt,
      observedAtEt: formatEt(reading.observedAt),
      ageMinutes: reading.ageMinutes ?? observationAgeMinutes(reading.observedAt),
      stale: reading.stale,
      source: reading.source,
      fields,
      href: stationPagePath(binding.stationId),
      dedupeKey: `bind:${binding.stationId}:${reading.observedAt ?? 'na'}`,
    });
  }
  return out;
}

export function snowGroundFromNohrsc(measured: MeasuredSnowReport[], now = Date.now()): SnowGroundReading[] {
  return measured.map((row) => {
    const b = row.binding;
    const reportMs = row.reportTimeUtc ? Date.parse(row.reportTimeUtc) : NaN;
    const stale = !Number.isFinite(reportMs) || now - reportMs > NOHRSC_STALE_MS;
    const value = stale ? null : row.value;
    const fields: SnowGroundField[] =
      value === null
        ? [{ label: 'Snow on the ground', value: 'No report in table', element: 'snowdepth' }]
        : [{ label: 'Snow on the ground', value: `${row.valueDisplay} in`, element: row.element }];
    return {
      stationId: b.stationId,
      name: b.stationName,
      operator: b.source === 'COCORAHS' ? 'CoCoRaHS' : b.network,
      relay: null,
      kind: b.source === 'COCORAHS' ? 'manual' : 'measured',
      distanceMi: b.distanceMi,
      elevationFt: b.stationElevationFt,
      elevationDiffFt: b.elevationDiffFt,
      observedAt: stale ? null : row.reportTimeUtc,
      observedAtEt: stale ? null : row.reportTimeEt,
      ageMinutes: row.reportTimeUtc ? observationAgeMinutes(row.reportTimeUtc, now) : null,
      stale,
      source: b.source === 'COCORAHS' ? 'COCORAHS' : 'NOHRSC',
      fields,
      href: stationPagePath(b.stationId),
      dedupeKey: row.dedupeKey,
    };
  });
}

export function snowGroundFromScan(place: MountainPlace, scan: NrcsScanReading[]): SnowGroundReading[] {
  return scan.map((row) => {
    const distanceMi = Math.round(milesBetween(place.lat, place.lon, row.config.lat, row.config.lon) * 10) / 10;
    const elevationDiffFt = place.elevationFt != null ? row.config.elevationFt - place.elevationFt : null;
    const fields: SnowGroundField[] =
      row.snowDepthIn === null
        ? [{ label: 'Snow on the ground', value: 'No recent reading', element: 'snowdepth' }]
        : [{ label: 'Snow on the ground', value: `${row.snowDepthIn} in`, element: 'snowdepth' }];
    return {
      stationId: `SCAN-${row.config.sitenum}`,
      name: `${row.config.name} SCAN #${row.config.sitenum}`,
      operator: 'USDA NRCS',
      relay: null,
      kind: 'measured',
      distanceMi,
      elevationFt: row.config.elevationFt,
      elevationDiffFt,
      observedAt: row.observedAt,
      observedAtEt: formatEt(row.observedAt),
      ageMinutes: observationAgeMinutes(row.observedAt),
      stale: observationAgeMinutes(row.observedAt) === null || (observationAgeMinutes(row.observedAt) ?? 999) > 3 * 60,
      source: 'NRCS',
      fields,
      href: stationPagePath(`SCAN-${row.config.sitenum}`),
      dedupeKey: `scan:${row.config.sitenum}:${row.observedAt ?? 'na'}`,
    };
  });
}

export function observerPlaceholders(
  stations: PlaceStations,
  readings: Record<string, MeasuredStation>,
  mesonetById: Map<string, MesonetStation>,
): SnowGroundReading[] {
  return stations.observers
    .filter((link) => {
      const r = readings[link.station.id];
      return r && !hasSnowSignal(r, mesonetById.get(link.station.id));
    })
    .map((link) => {
      const reading = readings[link.station.id]!;
      const entry = findStation(link.station.id);
      const observedAt = reading.observedAt;
      const age = observedAt ? Date.now() - Date.parse(observedAt) : Infinity;
      const note = age > OBSERVER_STALE_MS ? 'No recent report' : 'Waiting for today’s report';
      return {
        stationId: link.station.id,
        name: reading.name,
        operator: reading.name.replace(/\s*\(observer\)\s*$/i, ''),
        relay: 'IEM (relay)',
        kind: 'manual' as const,
        distanceMi: link.distanceMi,
        elevationFt: reading.elevationFt,
        elevationDiffFt: link.stationLowerByFt !== null ? -link.stationLowerByFt : null,
        observedAt: age <= OBSERVER_STALE_MS ? observedAt : null,
        observedAtEt: age <= OBSERVER_STALE_MS ? formatEt(observedAt) : null,
        ageMinutes: observedAt ? Math.round(age / 60_000) : null,
        stale: age > OBSERVER_STALE_MS,
        source: 'OBSERVER',
        fields: [{ label: 'Snow report', value: note, element: 'unknown' as const }],
        href: entry?.coop ? coopPageUrl(entry.coop.network, entry.coop.id) : stationPagePath(link.station.id),
        dedupeKey: `obs-empty:${link.station.id}`,
      };
    });
}