import type { NwsStationLatest } from '@/lib/mountain-weather/mansfield-types';
import {
  isPlaceholderStationName,
  isUsableMeasurement,
  stationFieldByKey,
  stationFieldTempF,
  stationFieldWindMph,
} from '@/lib/mountain-weather/parse/nws-station-units';
import { plausibleWind } from '@/lib/mountain-weather/wind-plausibility';

export function observationAgeMinutes(timestamp: string | null, now = Date.now()): number | null {
  if (!timestamp) return null;
  const t = Date.parse(timestamp);
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.round((now - t) / 60_000));
}

/** A wind chill the station itself reported. Null when it sent none; never worked out here. */
function reportedWindChillFromStation(station: NwsStationLatest): number | null {
  return stationFieldTempF(station.fields, 'windChill');
}

/** The station's own feels-like: the wind chill or heat index it reports. Never worked out here. */
function feelsLikeFromStation(station: NwsStationLatest): number | null {
  const chill = reportedWindChillFromStation(station);
  if (chill !== null) return chill;
  return stationFieldTempF(station.fields, 'heatIndex');
}

export function stationHasPlaceholderName(station: NwsStationLatest): boolean {
  if (isPlaceholderStationName(station.stationName)) return true;
  return false;
}

export function stationObservationStale(
  timestamp: string | null,
  expectedEveryHours = 1,
  now = Date.now(),
): boolean {
  const age = observationAgeMinutes(timestamp, now);
  if (age === null) return true;
  return age > expectedEveryHours * 2 * 60;
}

/** The fields the live list and the headline read, each of which keeps its own observation time. */
export type ScalarFieldKey = 'temperature' | 'windSpeed' | 'windGust' | 'windChill';

/**
 * The station's live numbers, each from the report it actually came from. `observedAt` and `ageMinutes` are the time
 * of the newest data shown (not simply the newest report, which may have been empty), and `fieldObservedAt` gives
 * each number's own time. `unverified` lists numbers NWS quality control marked failed, questioned or bad.
 */
export function stationMeasuredScalars(station: NwsStationLatest, now = Date.now()) {
  const tempF = stationFieldTempF(station.fields, 'temperature');
  const rawWind = plausibleWind(
    stationFieldWindMph(station.fields, 'windSpeed'),
    stationFieldWindMph(station.fields, 'windGust'),
  );
  const windMph = rawWind.windSpeed;
  const gustMph = rawWind.windGust;
  const reportedWindChillF = reportedWindChillFromStation(station);
  const windChillF = feelsLikeFromStation(station);
  const feelsKey = stationFieldTempF(station.fields, 'windChill') !== null ? 'windChill' : 'heatIndex';

  const timeOf = (key: string): string | null => {
    const field = stationFieldByKey(station.fields, key);
    return field ? (field.observedAt ?? station.timestamp) : null;
  };
  const fieldObservedAt: Partial<Record<ScalarFieldKey, string>> = {};
  const note = (name: ScalarFieldKey, value: number | null, key: string) => {
    const at = timeOf(key);
    if (value !== null && at) fieldObservedAt[name] = at;
  };
  note('temperature', tempF, 'temperature');
  note('windSpeed', windMph, 'windSpeed');
  note('windGust', gustMph, 'windGust');
  note('windChill', windChillF, feelsKey);

  const unverified: ScalarFieldKey[] = [];
  const suspect = (name: ScalarFieldKey, key: string, value: number | null) => {
    if (value !== null && stationFieldByKey(station.fields, key)?.qcSuspect) unverified.push(name);
  };
  suspect('temperature', 'temperature', tempF);
  suspect('windSpeed', 'windSpeed', windMph);
  suspect('windGust', 'windGust', gustMph);

  // The row's time is that of the newest usable data, so a newest report with nothing in it does not date the row.
  const times = station.fields
    .filter(isUsableMeasurement)
    .filter((f) => (f.key !== 'windSpeed' || windMph !== null) && (f.key !== 'windGust' || gustMph !== null))
    .map((f) => Date.parse(f.observedAt ?? station.timestamp ?? ''))
    .filter((t) => !Number.isNaN(t));
  const observedAt = times.length > 0 ? new Date(Math.max(...times)).toISOString() : station.timestamp;
  return {
    tempF,
    windMph,
    gustMph,
    windChillF,
    reportedWindChillF,
    observedAt,
    ageMinutes: observationAgeMinutes(observedAt, now),
    fieldObservedAt,
    unverified,
  };
}
