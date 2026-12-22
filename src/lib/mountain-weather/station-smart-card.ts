import { formatColumnValue, type ColumnId } from '@/lib/mountain-weather/station-columns';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import type { PlaceStationLink } from '@/lib/mountain-weather/place-stations';
import { stationCompactTag } from '@/lib/mountain-weather/place-station-compact';

export type StationCardReading = {
  label: string;
  value: string;
  sub?: string;
};

export type StationCardHero =
  | {
      kind: 'weather';
      temp: number | null;
      wind: number | null;
      gust: number | null;
      extras: StationCardReading[];
    }
  | { kind: 'readings'; primary: StationCardReading }
  | { kind: 'empty' };

/** Shown inline on place Now-tab station rows (hiking essentials only). */
const INLINE_COLUMNS: Array<{ id: ColumnId; label: string; suffix?: string }> = [
  { id: 'snowfallDay', label: 'New snow', suffix: ' in' },
  { id: 'precipDay', label: '24h precip', suffix: ' in' },
];

/** Everything else goes under More readings on the place Now tab. */
const MORE_COLUMNS: Array<{ id: ColumnId; label: string; suffix?: string }> = [
  { id: 'precipHour', label: 'Precip, last hour', suffix: ' in' },
  { id: 'humidity', label: 'Humidity', suffix: '%' },
  { id: 'pressure', label: 'Pressure', suffix: ' inHg' },
  { id: 'pressureSeaLevel', label: 'Sea-level pressure', suffix: ' inHg' },
  { id: 'visibility', label: 'Visibility', suffix: ' mi' },
  { id: 'dewPoint', label: 'Dew point', suffix: '°F' },
  { id: 'solar', label: 'Solar', suffix: ' W/m²' },
  { id: 'soilTemp', label: 'Soil temp', suffix: '°F' },
  { id: 'soilMoisture', label: 'Soil moisture' },
  { id: 'windDir', label: 'Wind from', suffix: '°' },
  { id: 'highDay', label: 'High today', suffix: '°F' },
  { id: 'lowDay', label: 'Low today', suffix: '°F' },
  { id: 'windLull', label: 'Wind lull', suffix: ' mph' },
];

function columnReading(id: ColumnId, value: number | undefined, label: string, suffix?: string): StationCardReading | null {
  if (value === undefined || !Number.isFinite(value)) return null;
  const formatted = formatColumnValue(id, value);
  if (formatted === '—') return null;
  return { label, value: `${formatted}${suffix ?? ''}` };
}

function snowDepthReading(depth: number | null | undefined): StationCardReading | null {
  if (depth == null || !Number.isFinite(depth)) return null;
  const rounded = Math.round(depth * 10) / 10;
  return { label: 'Snow on the ground', value: `${rounded} in` };
}

function roadReadings(road: MeasuredStation['road']): StationCardReading[] {
  if (!road) return [];
  const out: StationCardReading[] = [];
  if (road.pavementTempF != null) {
    out.push({ label: 'Pavement', value: `${Math.round(road.pavementTempF)}°F` });
  }
  if (road.subsurfaceTempF != null) {
    out.push({ label: 'Subsurface', value: `${Math.round(road.subsurfaceTempF)}°F` });
  }
  if (road.condition) {
    out.push({ label: 'Road surface', value: road.condition });
  }
  return out;
}

function appendColumnRows(
  out: StationCardReading[],
  cols: Array<{ id: ColumnId; label: string; suffix?: string }>,
  reading: MeasuredStation,
) {
  for (const col of cols) {
    const row = columnReading(col.id, reading.columns?.[col.id], col.label, col.suffix);
    if (row) out.push(row);
  }
}

/** Hiking essentials inline under the temp/wind headline on place Now-tab rows. */
export function stationCardInlineReadings(reading: MeasuredStation): StationCardReading[] {
  const out: StationCardReading[] = [];
  const snow = snowDepthReading(reading.snowDepthIn);
  if (snow) out.push(snow);
  appendColumnRows(out, INLINE_COLUMNS, reading);
  if (reading.windChill != null) {
    out.push({ label: 'Feels like', value: `${reading.windChill}°F` });
  }
  return out;
}

/** All measurements on the station, in display priority (excluding temp/wind/gust handled in weather hero). */
export function stationCardAllReadings(reading: MeasuredStation): StationCardReading[] {
  const out: StationCardReading[] = [];
  const snow = snowDepthReading(reading.snowDepthIn);
  if (snow) out.push(snow);
  appendColumnRows(out, INLINE_COLUMNS, reading);
  appendColumnRows(out, MORE_COLUMNS, reading);
  out.push(...roadReadings(reading.road));
  if (reading.windChill != null) {
    out.push({ label: 'Feels like', value: `${reading.windChill}°F` });
  }
  return out;
}

function hasWeatherScalars(reading: MeasuredStation): boolean {
  return reading.temperature != null || reading.windSpeed != null;
}

/**
 * Primary hero for the Now-tab smart station card: temp/wind when the station sends them,
 * otherwise the station's main measured value (snow depth, precip, pressure, etc.).
 */
export function stationCardHero(reading: MeasuredStation | undefined): StationCardHero {
  if (!reading) return { kind: 'empty' };

  const all = stationCardAllReadings(reading);

  if (hasWeatherScalars(reading)) {
    return {
      kind: 'weather',
      temp: reading.temperature,
      wind: reading.windSpeed,
      gust: reading.windGust,
      extras: stationCardInlineReadings(reading),
    };
  }

  if (all.length === 0) return { kind: 'empty' };

  const [primary] = all;
  return { kind: 'readings', primary };
}

function readingsShownOnPlaceRow(reading: MeasuredStation, hero: StationCardHero): Set<string> {
  const shown = new Set(stationCardInlineReadings(reading).map((r) => r.label));
  if (hero.kind === 'readings') shown.add(hero.primary.label);
  return shown;
}

/** Extra tiles for the "More readings" section (not already shown in the hero). */
export function stationCardMoreTiles(reading: MeasuredStation | undefined): StationCardReading[] {
  if (!reading) return [];
  const hero = stationCardHero(reading);
  const skip = readingsShownOnPlaceRow(reading, hero);
  return stationCardAllReadings(reading).filter((r) => !skip.has(r.label));
}

/** Distance / elevation chip; trims redundant `0 mi` when the summit badge is shown. */
export function stationCardDistanceTag(link: PlaceStationLink, summitBadge: string | null): string | null {
  const full = stationCompactTag(link);
  if (!summitBadge || !link.atPlace) return full;
  if (full === '0 mi') return null;
  if (full.startsWith('0 mi · ')) return full.slice('0 mi · '.length);
  return full;
}

/** Inline meta chips for compact Now-tab station cards (distance/elevation · source). */
export function stationCardInlineMeta(
  link: PlaceStationLink,
  summitBadge: string | null,
  sourceLabel: string,
): string[] {
  const parts: string[] = [];
  if (summitBadge) parts.push(summitBadge);
  else {
    const distance = stationCardDistanceTag(link, summitBadge);
    if (distance) parts.push(distance);
  }
  if (sourceLabel) parts.push(sourceLabel);
  return parts;
}

const OBSERVER_INLINE: Array<{ id: ColumnId; label: string; suffix?: string }> = [
  { id: 'snowfallDay', label: 'New snow', suffix: ' in' },
  { id: 'precipDay', label: 'Precip', suffix: ' in' },
];

const OBSERVER_MORE: Array<{ id: ColumnId; label: string; suffix?: string }> = [
  { id: 'highDay', label: 'High', suffix: '°F' },
  { id: 'lowDay', label: 'Low', suffix: '°F' },
];

function observerSnowDepth(reading: MeasuredStation): StationCardReading | null {
  if (reading.snowDepthIn == null || !Number.isFinite(reading.snowDepthIn)) return null;
  const rounded = Math.round(reading.snowDepthIn * 10) / 10;
  return { label: 'Snow depth', value: `${rounded} in` };
}

export function observerWeatherHeadline(reading: MeasuredStation): string {
  const bits: string[] = [];
  if (reading.temperature != null && Number.isFinite(reading.temperature)) bits.push(`${reading.temperature}°F`);
  if (reading.windSpeed != null && Number.isFinite(reading.windSpeed)) {
    bits.push(`${reading.windSpeed} mph`);
    if (reading.windGust != null && reading.windGust > reading.windSpeed) bits.push(`gust ${reading.windGust}`);
  }
  return bits.join(' · ');
}

/** Inline snow/precip metrics for observer rows on the place Now tab. */
export function observerPlaceCardReadings(reading: MeasuredStation): StationCardReading[] {
  const out: StationCardReading[] = [];
  const depth = observerSnowDepth(reading);
  if (depth) out.push(depth);
  appendColumnRows(out, OBSERVER_INLINE, reading);
  return out;
}

/** High/low and other observer fields behind More readings. */
export function observerPlaceCardMoreTiles(reading: MeasuredStation): StationCardReading[] {
  const out: StationCardReading[] = [];
  appendColumnRows(out, OBSERVER_MORE, reading);
  return out;
}

/** Bold primary line: temp/wind when present, otherwise the main snow summary. */
export function observerPlaceCardHeadline(reading: MeasuredStation): string {
  const weather = observerWeatherHeadline(reading);
  if (weather) return weather;

  const bits: string[] = [];
  if (reading.snowDepthIn != null && Number.isFinite(reading.snowDepthIn)) {
    const rounded = Math.round(reading.snowDepthIn * 10) / 10;
    bits.push(`${rounded} in snow depth`);
  }
  const newSnow = reading.columns?.snowfallDay;
  if (newSnow !== undefined && Number.isFinite(newSnow)) {
    bits.push(`${formatColumnValue('snowfallDay', newSnow)} in new snow`);
  }
  const precip = reading.columns?.precipDay;
  if (precip !== undefined && Number.isFinite(precip) && bits.length === 0) {
    bits.push(`${formatColumnValue('precipDay', precip)} in precip`);
  }
  return bits.join(' · ');
}