import { calendarDayEt, feelsAt, hourEt, mphOf, spanValueAt } from '@/lib/mountain-weather/forecast-matrix';
import type { MtnMatrixOverlay } from '@/lib/mountain-weather/mtn-matrix-overlay';
import { windDirFromDegrees } from '@/lib/mountain-weather/parse/mtn-sky';
import type { ForecastSnippet, ForecastSpans } from '@/types/weather';

export type ForecastHour = {
  timeMs: number;
  dayKey: string;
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
const GRID_HOURS = 48;
/** With fewer summit hours left than this, the grid forecast is the more useful table. */
const MIN_SUMMIT_HOURS = 6;

function hourBase(timeMs: number) {
  const h = hourEt(timeMs);
  return {
    timeMs,
    dayKey: calendarDayEt(new Date(timeMs).toISOString()),
    label: `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`,
    night: h < 6 || h >= 18,
  };
}

/**
 * The next hours, one by one. Peaks with an NWS hourly mountain forecast use it, all from that one source; the rest use
 * the NWS grid forecast for the next 48 hours.
 */
export function buildForecastHours(
  periods: ForecastSnippet[],
  spans: ForecastSpans | null | undefined,
  overlay: MtnMatrixOverlay | null | undefined,
  nowMs: number,
): { source: 'summit' | 'grid'; hours: ForecastHour[] } {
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
  if (summit.length >= MIN_SUMMIT_HOURS) return { source: 'summit', hours: summit };

  return {
    source: 'grid',
    hours: ahead.slice(0, GRID_HOURS).map(({ p, t }) => ({
      ...hourBase(t),
      shortForecast: p.shortForecast ?? null,
      tempF: p.temperature,
      feelsF: feelsAt(spans, p),
      windMph: mphOf(p.windSpeed),
      windDir: p.windDirection ?? null,
      gustMph: spanValueAt(spans?.gustMph, t),
      precipPct: p.precipChance ?? null,
      sky: null,
      lightning: null,
    })),
  };
}
