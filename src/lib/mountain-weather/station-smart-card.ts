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
  | { kind: 'readings'; primary: StationCardReading; secondary?: StationCardReading }
  | { kind: 'empty' };

const PROMOTED_COLUMN: Array<{ id: ColumnId; label: string; suffix?: string }> = [
  { id: 'snowfallDay', label: 'New snow', suffix: ' in' },
  { id: 'precipDay', label: '24h precip', suffix: ' in' },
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

/** All measurements on the station, in display priority (excluding temp/wind/gust/chill handled in weather hero). */
export function stationCardAllReadings(reading: MeasuredStation): StationCardReading[] {
  const out: StationCardReading[] = [];
  const snow = snowDepthReading(reading.snowDepthIn);
  if (snow) out.push(snow);
  for (const col of PROMOTED_COLUMN) {
    const row = columnReading(col.id, reading.columns?.[col.id], col.label, col.suffix);
    if (row) out.push(row);
  }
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
      extras: all,
    };
  }

  if (all.length === 0) return { kind: 'empty' };

  const [primary, ...rest] = all;
  return { kind: 'readings', primary, secondary: rest[0] };
}

/** Extra tiles for the "More readings" section (not already shown in the hero). */
export function stationCardMoreTiles(reading: MeasuredStation | undefined): StationCardReading[] {
  if (!reading) return [];
  const hero = stationCardHero(reading);
  if (hero.kind === 'weather') return hero.extras;
  if (hero.kind === 'readings') {
    const skip = new Set([hero.primary.label, hero.secondary?.label].filter(Boolean) as string[]);
    return stationCardAllReadings(reading).filter((r) => !skip.has(r.label));
  }
  return [];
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

const OBSERVER_GRID: Array<{ id: ColumnId; label: string; suffix?: string }> = [
  { id: 'snowfallDay', label: 'New snow', suffix: ' in' },
  { id: 'precipDay', label: 'Precip', suffix: ' in' },
  { id: 'highDay', label: 'High', suffix: '°F' },
  { id: 'lowDay', label: 'Low', suffix: '°F' },
];

function observerSnowDepth(reading: MeasuredStation): StationCardReading | null {
  if (reading.snowDepthIn == null || !Number.isFinite(reading.snowDepthIn)) return null;
  const rounded = Math.round(reading.snowDepthIn * 10) / 10;
  return { label: 'Snow depth', value: `${rounded} in` };
}

/** Structured metrics for an observer row on the place Now tab (every reported field). */
export function observerPlaceCardReadings(reading: MeasuredStation): StationCardReading[] {
  const out: StationCardReading[] = [];
  const depth = observerSnowDepth(reading);
  if (depth) out.push(depth);
  if (reading.temperature != null && Number.isFinite(reading.temperature)) {
    out.push({ label: 'Temperature', value: `${reading.temperature}°F` });
  }
  for (const col of OBSERVER_GRID) {
    const row = columnReading(col.id, reading.columns?.[col.id], col.label, col.suffix);
    if (row) out.push(row);
  }
  return out;
}

/** Bold primary line for observer reports: temp and/or snow readings, never hiding what they sent. */
export function observerPlaceCardHeadline(reading: MeasuredStation): string {
  const bits: string[] = [];
  if (reading.temperature != null && Number.isFinite(reading.temperature)) bits.push(`${reading.temperature}°F`);
  const high = reading.columns?.highDay;
  const low = reading.columns?.lowDay;
  if (high !== undefined && low !== undefined && Number.isFinite(high) && Number.isFinite(low)) {
    bits.push(`high ${formatColumnValue('highDay', high)}° · low ${formatColumnValue('lowDay', low)}°`);
  } else if (high !== undefined && Number.isFinite(high)) {
    bits.push(`high ${formatColumnValue('highDay', high)}°`);
  } else if (low !== undefined && Number.isFinite(low)) {
    bits.push(`low ${formatColumnValue('lowDay', low)}°`);
  }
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