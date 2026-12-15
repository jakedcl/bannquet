import type { BriefPointForecast } from '@/lib/weather-point-brief';
import { windDetail } from '@/lib/maps/point-forecast-popup';

export type CornerForecastState =
  | { kind: 'loading' }
  | { kind: 'ok'; line: string }
  | { kind: 'error'; line: string };

/** One line for the corner chip: period, temp, short text, wind. */
export function briefCornerForecastLine(brief: BriefPointForecast): string {
  const wind = windDetail(brief.windSpeed, brief.windDirection);
  const parts = [
    brief.periodName,
    `${Math.round(brief.temperature)}°`,
    brief.shortForecast,
    wind,
  ].filter((part): part is string => Boolean(part));
  return parts.join(' · ');
}