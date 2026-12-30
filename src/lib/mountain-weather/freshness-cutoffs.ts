import type { StationSource } from '@/lib/mountain-weather/stations';

/**
 * The one table of "how old is too old" for station readings, read by the live list (measured-conditions.ts), the
 * station page (StationView), the headline numbers (weather-extremes.ts), the "Live" prefix (observation-age.ts),
 * the snow readers and the stored-reading fallback (station-store-merge.ts). Change a number here and all of them follow.
 *
 * - `staleAfterMin`: older than this and the reading is greyed out with its age. It is never "right now": it is out of
 *   the headline numbers and not labelled Live. `null` means the source gives no time at all, so it never counts as live.
 * - `dropAfterMin`: older than this and the live list stops showing the reading (the station says "not reporting").
 *   For observers it is when their values go blank while the row stays listed. It is also the oldest age a saved
 *   (stored) reading may be shown at.
 *
 * Each line says why: roughly three times how often the source publishes, so one missed update is not "old".
 */
export type FreshnessCutoff = {
  staleAfterMin: number | null;
  dropAfterMin: number;
  /**
   * How old a number may be and still count in the headline ("right now") numbers. 0 means the source never counts there:
   * once-a-day and table sources are shown with their age but are not "right now". For live sensors it is the stale cutoff.
   */
  headlineMaxMin: number;
  why: string;
};

const MIN = 1;
const HOUR = 60;
const DAY = 24 * HOUR;

export const FRESHNESS_CUTOFFS: Record<StationSource, FreshnessCutoff> = {
  NWS: { staleAfterMin: 90 * MIN, dropAfterMin: 6 * HOUR, headlineMaxMin: 90, why: 'Airport and NWS stations report hourly; a special report can come sooner. 90 min is one missed hour.' },
  MWO: { staleAfterMin: 20 * MIN, dropAfterMin: 6 * HOUR, headlineMaxMin: 20, why: 'The Observatory mesonet publishes every 5 minutes.' },
  NYSM: { staleAfterMin: 20 * MIN, dropAfterMin: 6 * HOUR, headlineMaxMin: 20, why: 'The New York State Mesonet publishes every 5 minutes.' },
  COMPASS: { staleAfterMin: 90 * MIN, dropAfterMin: 6 * HOUR, headlineMaxMin: 90, why: 'State road stations through New England Compass often report on 35–45 minute cycles, and the post can lag. 90 min covers one missed cycle plus that lag.' },
  WEATHERLINK: { staleAfterMin: 15 * MIN, dropAfterMin: 6 * HOUR, headlineMaxMin: 15, why: 'A WeatherLink page updates every few minutes (Saddleback).' },
  AMBIENT: { staleAfterMin: 15 * MIN, dropAfterMin: 6 * HOUR, headlineMaxMin: 15, why: 'An Ambient Weather station updates every few minutes (Mad River Glen).' },
  ASRC: { staleAfterMin: 60 * MIN, dropAfterMin: 6 * HOUR, headlineMaxMin: 60, why: 'Whiteface summit (UAlbany) cadence is unverified: the feed has been down since 2026-11-30. One hour until it is known.' },
  RESORT: { staleAfterMin: null, dropAfterMin: 6 * HOUR, headlineMaxMin: 0, why: 'The Killington page gives no observation time, so it is shown as "time unknown" and never counts as live.' },
  OBSERVER: { staleAfterMin: 48 * HOUR, dropAfterMin: 72 * HOUR, headlineMaxMin: 0, why: 'A volunteer reports once a day, often around 7 AM. Yesterday morning is still the latest report until the next one, so old starts at 48 h. Values go blank after 72 h (the row stays listed).' },
  COCORAHS: { staleAfterMin: 48 * HOUR, dropAfterMin: 72 * HOUR, headlineMaxMin: 0, why: 'A volunteer reports once a day. Yesterday morning is still current until the next report, so old starts at 48 h. Values go blank after 72 h.' },
  NRCS: { staleAfterMin: 3 * HOUR, dropAfterMin: 24 * HOUR, headlineMaxMin: 180, why: 'SCAN sensors report hourly and the API runs a little behind.' },
  NOHRSC: { staleAfterMin: 48 * HOUR, dropAfterMin: 4 * DAY, headlineMaxMin: 0, why: 'The NOHRSC snow depth table is published about every 6 hours, from reports that can be a day old. 48 h covers a daily report plus a missed day.' },
  NWS_HYD: { staleAfterMin: 48 * HOUR, dropAfterMin: 4 * DAY, headlineMaxMin: 0, why: 'The Mansfield snow stake product is issued once a day, in winter. Old after 48 h, so yesterday’s stake is not greyed before today’s arrives.' },
};

/** Used for a reading whose source is not known (a plain stat with no source): treated like an NWS station. */
const DEFAULT_SOURCE: StationSource = 'NWS';

export function freshnessCutoff(source: StationSource | undefined): FreshnessCutoff {
  return FRESHNESS_CUTOFFS[source ?? DEFAULT_SOURCE];
}

/** Minutes after which a reading is greyed out as old; null when the source gives no time. */
export function staleAfterMinutes(source: StationSource | undefined): number | null {
  return freshnessCutoff(source).staleAfterMin;
}

/**
 * Hours to pass to the source receipt. The receipt calls a row late after twice this,
 * which is the same moment the station cutoff greys the reading.
 */
export function stationReceiptHours(source: StationSource | undefined): number {
  const stale = staleAfterMinutes(source);
  if (stale == null) return 1;
  return stale / 60 / 2;
}

/** Minutes after which the live list drops the reading (or an observer's values go blank). */
export function dropAfterMinutes(source: StationSource | undefined): number {
  return freshnessCutoff(source).dropAfterMin;
}

/**
 * How old a reading may be and still claim "right now" in the headline numbers. For live sensors it is the source's own
 * stale cutoff, so a 5-minute mesonet cannot claim "right now" at 90 minutes; daily and table sources never count (0).
 */
export function headlineWindowMinutes(source: StationSource | undefined): number {
  return freshnessCutoff(source).headlineMaxMin;
}

/** True when a reading of this age is old for its source. An unknown age is old. */
export function isStaleFor(source: StationSource | undefined, ageMinutes: number | null): boolean {
  const limit = staleAfterMinutes(source);
  if (limit === null || ageMinutes === null) return true;
  return ageMinutes > limit;
}

/** True when a reading of this age is past the drop cutoff. An unknown age is dropped. */
export function isDroppedFor(source: StationSource | undefined, ageMinutes: number | null): boolean {
  return ageMinutes === null || ageMinutes > dropAfterMinutes(source);
}

/** How a drop cutoff reads in a not-reporting reason: "6 hours", "24 hours", "4 days". */
export function dropAfterPhrase(source: StationSource | undefined): string {
  const hours = Math.round(dropAfterMinutes(source) / HOUR);
  return hours >= 48 && hours % 24 === 0 ? `${hours / 24} days` : `${hours} hours`;
}
