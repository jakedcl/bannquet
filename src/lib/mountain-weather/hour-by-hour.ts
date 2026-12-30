import {
  amountBlocks,
  feelsAt,
  forecastDayKey,
  hourEt,
  mphOf,
  shortConditionLabel,
  spanValueAt,
  type AmountBlock,
  type ForecastMatrixCell,
} from '@/lib/mountain-weather/forecast-matrix';
import type { MtnMatrixOverlay } from '@/lib/mountain-weather/mtn-matrix-overlay';
import { windDirFromDegrees } from '@/lib/mountain-weather/parse/mtn-sky';
import type { ForecastSnippet, ForecastSpans, ModelAmounts } from '@/types/weather';

export type ForecastHour = {
  timeMs: number;
  /** Forecast day, 6 AM to 6 AM, the same as the chart's columns. */
  dayKey: string;
  /** The peak's own NWS mountain forecast, or the NWS grid square. */
  from: 'summit' | 'grid';
  /** "9 PM" */
  label: string;
  night: boolean;
  shortForecast: string | null;
  tempF: number | null;
  feelsF: number | null;
  windMph: number | null;
  windDir: string | null;
  gustMph: number | null;
  precipPct: number | null;
  sky: string | null;
  lightning: string | null;
};

const HOUR_MS = 3_600_000;

function hourLabel(timeMs: number): string {
  const h = hourEt(timeMs);
  return `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
}

function hourBase(timeMs: number) {
  const h = hourEt(timeMs);
  return {
    timeMs,
    dayKey: forecastDayKey(timeMs),
    label: hourLabel(timeMs),
    night: h < 6 || h >= 18,
  };
}

/**
 * Every hour from now to the end of the forecast. Peaks with an NWS hourly mountain forecast use it for as long as it
 * runs (a day or two), then the NWS grid forecast.
 */
export function buildForecastHours(
  periods: ForecastSnippet[],
  spans: ForecastSpans | null | undefined,
  overlay: MtnMatrixOverlay | null | undefined,
  nowMs: number,
): ForecastHour[] {
  const ahead = periods
    .map((p) => ({ p, t: Date.parse(p.startTime) }))
    .filter(({ t }) => t + HOUR_MS > nowMs);
  const words = new Map(ahead.map(({ p, t }) => [t, p.shortForecast ?? null]));

  const summit = (overlay?.rows ?? []).flatMap((row): ForecastHour[] => {
    const t = row.timeIso ? Date.parse(row.timeIso) : NaN;
    if (!(t + HOUR_MS > nowMs) || row.tempF == null) return [];
    return [
      {
        ...hourBase(t),
        from: 'summit',
        shortForecast: words.get(t) ?? null,
        tempF: row.tempF,
        feelsF: row.windChillF,
        windMph: row.windMph,
        windDir: windDirFromDegrees(row.windDirDeg),
        gustMph: row.gustMph,
        precipPct: row.precipPct,
        sky: row.sky,
        lightning: row.lightning,
      },
    ];
  });
  const summitTimes = new Set(summit.map((h) => h.timeMs));
  const grid = ahead
    .filter(({ t }) => !summitTimes.has(t))
    .map(
      ({ p, t }): ForecastHour => ({
        ...hourBase(t),
        from: 'grid',
        shortForecast: p.shortForecast ?? null,
        tempF: p.temperature,
        feelsF: feelsAt(spans, p),
        windMph: mphOf(p.windSpeed),
        windDir: p.windDirection ?? null,
        gustMph: spanValueAt(spans?.gustMph, t),
        precipPct: p.precipChance ?? null,
        sky: null,
        lightning: null,
      }),
    );
  return [...summit, ...grid].sort((a, b) => a.timeMs - b.timeMs);
}

/** Days with hours when NWS sent no amounts to go by. */
const HOURLY_DAYS_FALLBACK = 3;

/**
 * The days worth showing by the hour: today, then each full day NWS gives its own snow or water amounts for (about
 * three). Past that NWS still lists every hour, but from much coarser steps, so those days stay AM / PM / Night.
 */
export function hourlyDays(hours: ForecastHour[], spans: ForecastSpans | null | undefined): Set<string> {
  const keys = [...new Set(hours.map((h) => h.dayKey))];
  const blocks = amountBlocks([...(spans?.snowIn ?? []), ...(spans?.waterIn ?? [])], undefined);
  if (blocks.length === 0) return new Set(keys.slice(0, HOURLY_DAYS_FALLBACK));
  const amountsEnd = Math.max(...blocks.map((b) => b.endMs));
  const past = keys.findIndex((key, i) => i > 0 && hours.some((h) => h.dayKey === key && h.timeMs + HOUR_MS > amountsEnd));
  return new Set(past === -1 ? keys : keys.slice(0, past));
}

/** How a snow or water amount sits in the hour columns. NWS gives one amount for up to 6 hours, so its cell covers them all. */
export type HourAmountSpan = {
  /** Columns the cell covers; 0 when an earlier cell already covers this hour. */
  span: number;
  /** The amount is counted in the day before or after, so the cell stays blank here. */
  elsewhere: boolean;
  /** Set when the amount began before the first hour shown: "7 AM". */
  since?: string;
};

export type ForecastHourColumn = { hour: ForecastHour; cell: ForecastMatrixCell; snow: HourAmountSpan; water: HourAmountSpan };

function placeAmounts(hours: ForecastHour[], blocks: AmountBlock[]): { at: HourAmountSpan; block: AmountBlock | null }[] {
  const blockAt = (h: ForecastHour) => blocks.find((b) => h.timeMs >= b.startMs && h.timeMs < b.endMs) ?? null;
  return hours.map((hour, i) => {
    const block = blockAt(hour);
    if (!block) return { at: { span: 1, elsewhere: false }, block: null };
    if (i > 0 && blockAt(hours[i - 1]) === block) return { at: { span: 0, elsewhere: false }, block: null };
    const elsewhere = block.dayKey !== hour.dayKey;
    const span = hours.slice(i).filter((h) => blockAt(h) === block).length;
    const since = !elsewhere && block.startMs < hour.timeMs ? hourLabel(block.startMs) : undefined;
    return { at: { span, elsewhere, ...(since ? { since } : {}) }, block: elsewhere ? null : block };
  });
}

/** One day of the chart as hour columns, with the same rows as its AM / PM / Night columns. */
export function buildHourColumns(
  hours: ForecastHour[],
  spans: ForecastSpans | null | undefined,
  model: ModelAmounts | null | undefined,
): ForecastHourColumn[] {
  const snow = placeAmounts(hours, amountBlocks(spans?.snowIn, model?.snowIn));
  const water = placeAmounts(hours, amountBlocks(spans?.waterIn, model?.waterIn));
  return hours.map((hour, i) => ({
    hour,
    snow: snow[i].at,
    water: water[i].at,
    cell: {
      shortForecast: hour.shortForecast,
      conditionLabel: shortConditionLabel(hour.shortForecast),
      skyCover: spanValueAt(spans?.skyCoverPct, hour.timeMs),
      ceilingFt: spanValueAt(spans?.ceilingFt, hour.timeMs),
      windMph: hour.windMph,
      windDir: hour.windDir,
      gustMph: hour.gustMph,
      snowIn: snow[i].block?.value ?? null,
      waterIn: water[i].block?.value ?? null,
      snowFromModel: snow[i].block?.fromModel ?? false,
      waterFromModel: water[i].block?.fromModel ?? false,
      precipPct: hour.precipPct,
      maxF: hour.tempF,
      minF: hour.tempF,
      feelsF: hour.feelsF,
    },
  }));
}
