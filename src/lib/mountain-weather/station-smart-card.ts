import { snowInchesText } from '@/lib/mountain-weather/snow-amount-text';
import { formatColumnValue, type ColumnId } from '@/lib/mountain-weather/station-columns';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';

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
  { id: 'precipDay', label: 'Precip, source’s day', suffix: ' in' },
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
  return { label: 'Snow on the ground', value: snowInchesText(depth) };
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

const OBSERVER_INLINE: Array<{ id: ColumnId; label: string; suffix?: string }> = [
  { id: 'snowfallDay', label: 'New snow', suffix: ' in' },
  { id: 'precipDay', label: 'Precip', suffix: ' in' },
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