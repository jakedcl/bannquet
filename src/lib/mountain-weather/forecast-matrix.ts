import type { ForecastSnippet, ForecastSpans, GridSpan, ModelAmounts } from '@/types/weather';
import type { PlaceSkyData } from '@/lib/mountain-weather/sky-types';
import { nwsApparentTemperatureF } from '@/lib/nws-apparent-temperature';

export type DayPart = 'am' | 'pm' | 'night';

/** One AM, PM or Night column. A night belongs to the day it starts on (6 PM to 6 AM). */
export type ForecastMatrixColumn = {
  key: string;
  dayKey: string;
  weekday: string;
  dayOfMonth: string;
  part: DayPart;
};

export type ForecastMatrixCell = {
  shortForecast: string | null;
  conditionLabel: string;
  skyCover: number | null;
  ceilingFt: number | null;
  windMph: number | null;
  windDir: string | null;
  gustMph: number | null;
  snowIn: number | null;
  /** Rain plus melted snow. */
  waterIn: number | null;
  /** The snow or water amount is partly or all from the model, not the NWS forecast. */
  snowFromModel: boolean;
  waterFromModel: boolean;
  precipPct: number | null;
  maxF: number | null;
  minF: number | null;
  feelsF: number | null;
};

const ET = 'America/New_York';
const HOUR_MS = 3_600_000;
const PART_HOURS: Record<DayPart, number> = { am: 6, pm: 6, night: 12 };

export function mphOf(text: string | null | undefined): number | null {
  if (!text) return null;
  const numbers = text.match(/\d+(\.\d+)?/g);
  if (!numbers) return null;
  return Math.max(...numbers.map(Number));
}

// Made once: these run for every hour of every row, and each new formatter takes native memory the server
// is slow to give back. Building them per call used gigabytes and froze pages.
const HOUR_ET = new Intl.DateTimeFormat('en-US', { timeZone: ET, hour: 'numeric', hourCycle: 'h23' });
const DATE_ET = new Intl.DateTimeFormat('en-CA', { timeZone: ET, year: 'numeric', month: '2-digit', day: '2-digit' });

export function hourEt(ms: number): number {
  return Number(HOUR_ET.format(ms)) % 24;
}

export function dayPartEt(iso: string | number): DayPart {
  const h = hourEt(new Date(iso).getTime());
  if (h >= 6 && h < 12) return 'am';
  if (h >= 12 && h < 18) return 'pm';
  return 'night';
}

/** The forecast day an hour belongs to: the small hours count with the evening before. */
export function forecastDayKey(iso: string | number): string {
  const ms = new Date(iso).getTime();
  const shifted = hourEt(ms) < 6 ? ms - 6 * HOUR_MS : ms;
  return DATE_ET.format(shifted);
}

/** The plain calendar date in Eastern time. */
export function calendarDayEt(iso: string): string {
  return DATE_ET.format(new Date(iso));
}

function bucketKey(iso: string | number): string {
  return `${forecastDayKey(iso)}-${dayPartEt(iso)}`;
}

export function windSpeedTier(mph: number | null): 'calm' | 'moderate' | 'strong' | 'severe' | null {
  if (mph == null || !Number.isFinite(mph)) return null;
  if (mph < 20) return 'calm';
  if (mph < 40) return 'moderate';
  if (mph < 60) return 'strong';
  return 'severe';
}

const HEAT_BANDS = [
  [80, 'hot'],
  [65, 'warm'],
  [50, 'mild'],
  [40, 'cool'],
  [33, 'chilly'],
  [20, 'freeze'],
  [10, 'cold'],
  [0, 'frigid'],
  [-15, 'bitter'],
] as const;

export type HeatBand = (typeof HEAT_BANDS)[number][1] | 'extreme';

/** Color band for a temperature; the freeze band starts at 32. */
export function heatBand(f: number | null): HeatBand | null {
  if (f == null || !Number.isFinite(f)) return null;
  const rounded = Math.round(f);
  return HEAT_BANDS.find(([floor]) => rounded >= floor)?.[1] ?? 'extreme';
}

export function shortConditionLabel(text: string | null | undefined): string {
  if (!text?.trim()) return '—';
  let s = text.trim();
  s = s.replace(/^Chance\s+/i, '');
  s = s.replace(/^Slight\s+/i, '');
  s = s.replace(/Showers$/i, 'shwrs');
  s = s.replace(/Thunderstorms?$/i, 't-storms');
  if (s.length > 22) s = `${s.slice(0, 20).trim()}…`;
  return s;
}

function overlappingValues(spans: GridSpan[] | undefined, starts: number[]): number[] {
  if (!spans?.length) return [];
  return spans
    .filter(([start, hours]) => starts.some((t) => t >= start && t < start + hours * HOUR_MS))
    .map(([, , value]) => value);
}

/**
 * Total of the NWS amounts for one column. NWS gives one amount per block of up to 6 hours; each
 * block is counted once, in the column that holds its middle. Null when NWS gives no amount.
 */
function totalForColumn(spans: GridSpan[] | undefined, columnKey: string): number | null {
  const mine = (spans ?? []).filter(([start, hours]) => bucketKey(start + (hours / 2) * HOUR_MS) === columnKey);
  return mine.length ? mine.reduce((sum, [, , value]) => sum + value, 0) : null;
}

/** The model's blocks that start once the NWS amounts have ended. */
function blocksAfter(nws: GridSpan[] | undefined, model: GridSpan[] | undefined): GridSpan[] {
  const nwsEnd = Math.max(0, ...(nws ?? []).map(([start, hours]) => start + hours * HOUR_MS));
  return (model ?? []).filter(([start]) => start >= nwsEnd);
}

export type AmountBlock = { startMs: number; endMs: number; value: number; fromModel: boolean; dayKey: string };

/** Snow or water amounts as published, up to 6 hours each, with the chart day each one is counted in. */
export function amountBlocks(nws: GridSpan[] | undefined, model: GridSpan[] | undefined): AmountBlock[] {
  const block =
    (fromModel: boolean) =>
    ([start, hours, value]: GridSpan): AmountBlock => ({
      startMs: start,
      endMs: start + hours * HOUR_MS,
      value,
      fromModel,
      dayKey: forecastDayKey(start + (hours / 2) * HOUR_MS),
    });
  return [...(nws ?? []).map(block(false)), ...blocksAfter(nws, model).map(block(true))];
}

const maxOf = (values: number[]) => (values.length ? Math.max(...values) : null);
const minOf = (values: number[]) => (values.length ? Math.min(...values) : null);

export function spanValueAt(spans: GridSpan[] | undefined, t: number): number | null {
  return spans?.find(([start, hours]) => t >= start && t < start + hours * HOUR_MS)?.[2] ?? null;
}

/**
 * NWS grid wind chill, heat index, or apparent temperature when present; otherwise
 * official NWS wind-chill / heat-index formulas (see `nws-apparent-temperature.ts`).
 */
export function feelsAt(spans: ForecastSpans | null | undefined, period: ForecastSnippet): number | null {
  const t = Date.parse(period.startTime);
  const given =
    spanValueAt(spans?.windChillF, t) ?? spanValueAt(spans?.heatIndexF, t) ?? spanValueAt(spans?.apparentF, t);
  if (given != null) return Math.round(given);
  return nwsApparentTemperatureF(period.temperature, mphOf(period.windSpeed), spanValueAt(spans?.humidityPct, t));
}

/** AM / PM / Night for every day the hourly forecast covers, starting with the part of day it is now. */
export function buildForecastColumns(periods: ForecastSnippet[], nowMs = Date.now(), dayCount = 7): ForecastMatrixColumn[] {
  const counts = new Map<string, { startMs: number; count: number }>();
  for (const p of periods) {
    const startMs = Date.parse(p.startTime);
    if (Number.isNaN(startMs) || startMs + HOUR_MS <= nowMs) continue;
    const key = bucketKey(startMs);
    const seen = counts.get(key);
    if (seen) seen.count += 1;
    else counts.set(key, { startMs, count: 1 });
  }
  const columns: ForecastMatrixColumn[] = [];
  const entries = [...counts];
  entries.forEach(([key, { startMs, count }], index) => {
    const part = dayPartEt(startMs);
    // The hourly forecast stops mid-column; a cut-short last column would show a wrong high or low.
    if (index > 0 && index === entries.length - 1 && count < PART_HOURS[part] - 1) return;
    const dayKey = forecastDayKey(startMs);
    const noon = new Date(`${dayKey}T12:00:00Z`);
    columns.push({
      key,
      dayKey,
      part,
      weekday: noon.toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long' }),
      dayOfMonth: String(noon.getUTCDate()),
    });
  });
  const days = [...new Set(columns.map((c) => c.dayKey))].slice(0, dayCount);
  return columns.filter((c) => days.includes(c.dayKey));
}

export function buildMatrixCells(
  columns: ForecastMatrixColumn[],
  periods: ForecastSnippet[],
  spans: ForecastSpans | null | undefined,
  nowMs = 0,
  model?: ModelAmounts | null,
): ForecastMatrixCell[] {
  const modelSnow = blocksAfter(spans?.snowIn, model?.snowIn);
  const modelWater = blocksAfter(spans?.waterIn, model?.waterIn);
  const snow = [...(spans?.snowIn ?? []), ...modelSnow];
  const water = [...(spans?.waterIn ?? []), ...modelWater];
  return columns.map((col) => {
    const bucket = periods.filter(
      (p) => Date.parse(p.startTime) + HOUR_MS > nowMs && bucketKey(p.startTime) === col.key,
    );
    const starts = bucket.map((p) => Date.parse(p.startTime));
    const wettest = bucket.reduce<ForecastSnippet | null>(
      (best, p) => (!best || (p.precipChance ?? 0) > (best.precipChance ?? 0) ? p : best),
      null,
    );
    const windiest = bucket.reduce<ForecastSnippet | null>(
      (best, p) => (!best || (mphOf(p.windSpeed) ?? 0) > (mphOf(best.windSpeed) ?? 0) ? p : best),
      null,
    );
    const temps = bucket.map((p) => p.temperature);
    const sky = starts.map((t) => spanValueAt(spans?.skyCoverPct, t)).filter((v): v is number => v != null);
    return {
      shortForecast: wettest?.shortForecast ?? null,
      conditionLabel: shortConditionLabel(wettest?.shortForecast),
      skyCover: sky.length ? sky.reduce((a, b) => a + b, 0) / sky.length : null,
      ceilingFt: minOf(overlappingValues(spans?.ceilingFt, starts)),
      windMph: mphOf(windiest?.windSpeed),
      windDir: windiest?.windDirection ?? null,
      gustMph: maxOf(overlappingValues(spans?.gustMph, starts)),
      snowIn: totalForColumn(snow, col.key),
      waterIn: totalForColumn(water, col.key),
      snowFromModel: totalForColumn(modelSnow, col.key) !== null,
      waterFromModel: totalForColumn(modelWater, col.key) !== null,
      precipPct: maxOf(bucket.map((p) => p.precipChance).filter((v): v is number => v != null)),
      maxF: maxOf(temps),
      minF: minOf(temps),
      feelsF: minOf(bucket.map((p) => feelsAt(spans, p)).filter((v): v is number => v != null)),
    };
  });
}

function timedEventDisplay(events: { phen: string; display: string }[] | undefined, phen: string): string | null {
  return events?.find((e) => e.phen === phen)?.display ?? null;
}

export function sunEventsForDay(sky: PlaceSkyData | null | undefined, dayKey: string): { sunrise: string | null; sunset: string | null } {
  const day = sky?.days.find((d) => d.dateEt === dayKey);
  if (!day) return { sunrise: null, sunset: null };
  return {
    sunrise: timedEventDisplay(day.sunEvents, 'Rise'),
    sunset: timedEventDisplay(day.sunEvents, 'Set'),
  };
}

export function moonEventsForDay(
  sky: PlaceSkyData | null | undefined,
  dayKey: string,
): { moonrise: string | null; moonset: string | null; phase: string | null } {
  const day = sky?.days.find((d) => d.dateEt === dayKey);
  if (!day) return { moonrise: null, moonset: null, phase: null };
  let phase: string | null = null;
  if (day.curphase) {
    phase = day.fracillum ? `${day.curphase} (${day.fracillum})` : day.curphase;
  } else if (day.fracillum) {
    phase = day.fracillum;
  }
  return {
    moonrise: timedEventDisplay(day.moonEvents, 'Rise'),
    moonset: timedEventDisplay(day.moonEvents, 'Set'),
    phase,
  };
}

/** Whether any column has a number for this row; rows without one are left out. */
export function matrixRowHas(cells: ForecastMatrixCell[], field: keyof ForecastMatrixCell): boolean {
  return cells.some((c) => c[field] != null);
}
