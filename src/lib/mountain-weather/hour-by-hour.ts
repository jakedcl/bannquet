import { feelsAt, forecastDayKey, hourEt, mphOf, spanValueAt } from '@/lib/mountain-weather/forecast-matrix';
import type { MtnMatrixOverlay } from '@/lib/mountain-weather/mtn-matrix-overlay';
import { windDirFromDegrees } from '@/lib/mountain-weather/parse/mtn-sky';
import type { ForecastSnippet, ForecastSpans } from '@/types/weather';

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

function hourBase(timeMs: number) {
  const h = hourEt(timeMs);
  return {
    timeMs,
    dayKey: forecastDayKey(timeMs),
    label: `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`,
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
