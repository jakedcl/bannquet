import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import { alertChipAt, type PlaceAlertChip } from '@/lib/mountain-weather/place-alerts';
import type { SourceResult } from '@/lib/mountain-weather/source-types';

/**
 * The home "This weekend" strip. Nothing here is calculated: a day's number is the NWS daytime
 * forecast temperature for that Saturday or Sunday, the wind is the NWS wind text for the same
 * period, and the alert is the strongest active NWS alert drawn over the mountain's point.
 */
export type WeekendDay = {
  day: 'Sat' | 'Sun';
  /** The NWS daytime forecast temperature, degrees F. */
  tempF: number;
  wind: string | null;
  phrase: string | null;
};

export type WeekendRow = {
  title: string;
  href: string;
  /** Saturday then Sunday; a day is left out when the forecast no longer (or does not yet) covers it. */
  days: WeekendDay[];
  alert: PlaceAlertChip | null;
};

const EASTERN_WEEKDAY = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'America/New_York' });

function weekdayOf(startTime: string): string | null {
  const time = Date.parse(startTime);
  return Number.isFinite(time) ? EASTERN_WEEKDAY.format(new Date(time)) : null;
}

/** The first daytime NWS period that starts on a Saturday and on a Sunday (Eastern time). */
export function weekendDaysFromBaseline(result: SourceResult<BaselineForecast>): WeekendDay[] {
  if (result.status === 'error' || !result.data) return [];
  const periods = result.data.forecastPeriods ?? [];
  const days: WeekendDay[] = [];
  for (const day of ['Sat', 'Sun'] as const) {
    const period = periods.find(
      (p) => p.isDaytime !== false && typeof p.temperature === 'number' && weekdayOf(p.startTime) === day,
    );
    if (!period) continue;
    const wind = [period.windDirection, period.windSpeed].filter((part) => part && part.trim()).join(' ');
    const gust = period.windGust?.trim();
    days.push({
      day,
      tempF: period.temperature,
      wind: wind ? (gust ? `${wind}, gusts ${gust}` : wind) : null,
      phrase: period.shortForecast?.trim() || null,
    });
  }
  return days;
}

const SEVERITY_RANK: Record<string, number> = { Extreme: 4, Severe: 3, Moderate: 2, Minor: 1 };

export type MainMountainHeadline = {
  /** The one plain sentence for the top of the strip. */
  text: string;
  /** The alert event the sentence is about; null when there is none or alerts could not be read. */
  event: string | null;
};

/**
 * One sentence from real data only: the highest-severity active NWS alert over any of the main
 * mountains. With none, it says so; when the alerts could not be read, it says that instead.
 */
export function mainMountainHeadline(
  alertsRead: boolean,
  features: GeoJSON.Feature[],
  places: Array<{ name: string; lat: number; lng: number }>,
): MainMountainHeadline {
  if (!alertsRead) return { text: 'Alerts did not load, so check the NWS before you go.', event: null };
  const hits = places.flatMap((place) => {
    const chip = alertChipAt(features, place.lat, place.lng);
    return chip ? [{ name: place.name, event: chip.event }] : [];
  });
  if (hits.length === 0) return { text: 'No weather alerts on the main mountains right now.', event: null };

  const severityOf = (event: string) =>
    SEVERITY_RANK[String(features.find((f) => f.properties?.event === event)?.properties?.severity ?? '')] ?? 0;
  const countOf = (event: string) => hits.filter((hit) => hit.event === event).length;
  const events = [...new Set(hits.map((hit) => hit.event))];
  events.sort((a, b) => severityOf(b) - severityOf(a) || countOf(b) - countOf(a));
  const event = events[0];
  const names = hits.filter((hit) => hit.event === event).map((hit) => hit.name);
  const where =
    names.length === 1
      ? names[0]
      : `${names[0]} and ${names.length - 1} other main ${names.length === 2 ? 'mountain' : 'mountains'}`;
  return { text: `${event} over ${where}.`, event };
}
