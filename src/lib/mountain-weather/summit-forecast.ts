import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import { alertLabel } from '@/lib/weather-glance';

/**
 * One summit on the home "Summit forecast" panel: the first NWS 12-hour period as
 * the forecaster wrote it. Nothing is calculated: the high and low are the
 * forecast temperatures of this period and the next, the wind and phrase are the
 * NWS text, and the time is the forecast's `updateTime`.
 */
export type SummitForecast = {
  title: string;
  href: string;
  /** NWS period name, e.g. "Today", "This Afternoon", "Tonight". */
  period: string | null;
  /** Daytime high of the first period; null when the forecast starts at night. */
  high: number | null;
  /** The night low that follows (or the first period's, when it is a night). */
  low: number | null;
  phrase: string | null;
  wind: string | null;
  issuedAt: string | null;
  alert: string | null;
};

export function summitForecastFromBaseline(
  result: SourceResult<BaselineForecast>,
  meta: { title: string; href: string },
): SummitForecast {
  const blank: SummitForecast = { ...meta, period: null, high: null, low: null, phrase: null, wind: null, issuedAt: null, alert: null };
  if (result.status === 'error' || !result.data) return blank;
  const data = result.data;
  const periods = data.forecastPeriods ?? [];
  const alert = alertLabel(data.hazards.map((hazard) => ({ event: hazard.event, severity: hazard.severity })));
  const first = periods[0];
  if (!first || typeof first.temperature !== 'number') return { ...blank, alert, issuedAt: data.forecastIssuedAt ?? null };

  const day = first.isDaytime !== false;
  const next = periods[1];
  const nightAfter = day && next && next.isDaytime === false && typeof next.temperature === 'number' ? next.temperature : null;
  const wind = [first.windDirection, first.windSpeed].filter((part) => part && part.trim()).join(' ');
  const gust = first.windGust?.trim();

  return {
    ...meta,
    period: first.name || null,
    high: day ? first.temperature : null,
    low: day ? nightAfter : first.temperature,
    phrase: first.shortForecast?.trim() || null,
    wind: wind ? (gust ? `${wind}, gusts ${gust}` : wind) : null,
    issuedAt: data.forecastIssuedAt ?? null,
    alert,
  };
}
