/**
 * Shared checks for live wind so a bad sensor spike cannot appear on the home card,
 * the ticker, the stations table, or a station page.
 *
 * The hard ceiling is the Mount Washington world-record surface gust of 231 mph
 * (12 April 1934). Nothing in this network should exceed that record. The relative
 * rule catches spikes that sneak under the ceiling: a gust more than 60 mph above a
 * near-calm or missing sustained wind, which is how MMNV1 reports 168–208 mph "gusts
 * only" with no accompanying speed. Real Mount Washington readings keep a strong
 * sustained wind under the gust (for example 120 with gusts 150, or 54 kt with gusts
 * 63 kt) and pass.
 */

/** Inclusive: a 231 mph gust, tying the record, is kept; 232 is not. */
export const MAX_PLAUSIBLE_WIND_MPH = 231;

/** A gust this many mph above a near-calm sustained wind is treated as a bad reading. */
export const MAX_GUST_ABOVE_NEAR_CALM_MPH = 60;

/** Sustained wind at or above this (mph) is strong enough that a large gust is not, by itself, absurd. */
export const NEAR_CALM_SUSTAINED_MPH = 10;

export type PlausibleWind = {
  windSpeed: number | null;
  windGust: number | null;
};

/** A single wind value: null, non-finite, negative, or above the record ceiling becomes missing. */
export function boundedWindMph(value: number | null | undefined): number | null {
  if (value == null || !Number.isFinite(value) || value < 0 || value > MAX_PLAUSIBLE_WIND_MPH) return null;
  return value;
}

/**
 * Returns the same pair with impossible values cleared. A rejected gust does not fall
 * back to some other gust; it is missing. Zero sustained wind is a real calm reading
 * and is kept, even when its gust is dropped.
 */
export function plausibleWind(speedMph: number | null | undefined, gustMph: number | null | undefined): PlausibleWind {
  const windSpeed = boundedWindMph(speedMph);
  const gust = boundedWindMph(gustMph);
  if (gust == null) return { windSpeed, windGust: null };
  const sustained = windSpeed ?? 0;
  if (sustained < NEAR_CALM_SUSTAINED_MPH && gust - sustained > MAX_GUST_ABOVE_NEAR_CALM_MPH) {
    return { windSpeed, windGust: null };
  }
  return { windSpeed, windGust: gust };
}

const DAILY_MAX_GUST = /daily|today|24\s*h|last 24/;
const GUST_NAME = /gust|peak/;

function isDailyMaxGust(sourceKey: string, label: string): boolean {
  return DAILY_MAX_GUST.test(`${sourceKey} ${label}`.toLowerCase());
}

function isGustName(sourceKey: string, label: string): boolean {
  return GUST_NAME.test(`${sourceKey} ${label}`.toLowerCase());
}

export type WindDisplayField = {
  sourceKey: string;
  label: string;
  group?: string;
  unit: string | null;
  value: number | string;
};

/**
 * Drops implausible mph wind fields from a station-page field list. Rejected keys are
 * returned in `rejected` so the page can list them as ignored (nothing is dropped silently).
 * Daily or "today's strongest" gusts only use the ceiling, not the near-calm relative rule,
 * because the current sustained wind may be calm after a windy day.
 */
export function omitImplausibleWindFields<T extends WindDisplayField>(
  fields: T[],
): { fields: T[]; rejected: Array<{ sourceKey: string; reason: string }> } {
  const speedField = fields.find(
    (f) => f.unit === 'mph' && f.group === 'wind' && typeof f.value === 'number' && !isGustName(f.sourceKey, f.label),
  );
  const speed = typeof speedField?.value === 'number' ? speedField.value : null;

  const kept: T[] = [];
  const rejected: Array<{ sourceKey: string; reason: string }> = [];
  for (const field of fields) {
    if (field.unit !== 'mph' || field.group !== 'wind' || typeof field.value !== 'number') {
      kept.push(field);
      continue;
    }
    const value = field.value;
    const ok = isGustName(field.sourceKey, field.label)
      ? isDailyMaxGust(field.sourceKey, field.label)
        ? boundedWindMph(value) !== null
        : plausibleWind(speed, value).windGust !== null
      : boundedWindMph(value) !== null;
    if (ok) kept.push(field);
    else rejected.push({ sourceKey: field.sourceKey, reason: 'an implausible wind reading, treated as missing' });
  }
  return { fields: kept, rejected };
}
