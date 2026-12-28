import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import { tidyLabel } from '@/lib/mountain-weather/format-display';
import { calendarDayEt, dayPartEt, forecastDayKey } from '@/lib/mountain-weather/forecast-matrix';
import type { MtnPointBundle } from '@/lib/mountain-weather/mtn-point-types';
import { pickRecBandForPlace } from '@/lib/mountain-weather/rec-place-elevation-band';
import type { RecOffice, RecPlaceSlice, RecSection } from '@/lib/mountain-weather/rec-types';
import type { SourceResult } from '@/lib/mountain-weather/source-types';

/** One day or night of written forecast. */
export type ForecastWordsPeriod = {
  key: string;
  name: string;
  text: string;
  /** From the general forecast for the grid square, not the mountain forecast. */
  general: boolean;
  /** For a town or notch: the same period's forecast for the summits above it. */
  above?: string;
};

export type ForecastWords = {
  /** The mountain forecast's credit; null when only the general forecast is shown. */
  mountain: {
    /** What the forecast is for: the summit and its elevation, or an area or elevation band. */
    label: string;
    office: RecOffice;
    issuedAt: string;
    status: SourceResult<unknown>['status'];
    sourceUrl: string;
  } | null;
  periods: ForecastWordsPeriod[];
};

/** Periods always covered, by the general forecast where the mountain one skips them. */
const MIN_PERIODS = 3;

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

type Slot = { date: string; night: boolean };

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const slotKey = (slot: Slot) => `${slot.date}-${slot.night ? 'night' : 'day'}`;
/** Sorts day before night within a date. */
const slotOrder = (slot: Slot) => `${slot.date}-${slot.night ? 1 : 0}`;

function slotOf(iso: string | number): Slot {
  return { date: forecastDayKey(iso), night: dayPartEt(iso) === 'night' };
}

/** The date each named period falls on. A holiday name ("New Years Day") follows the period before it. */
export function datePeriods(names: string[], issuedAt: string): Slot[] {
  const slots: Slot[] = [];
  for (const raw of names) {
    const name = raw.toLowerCase();
    const previous = slots.at(-1);
    const night = /night|evening/.test(name);
    const weekday = WEEKDAYS.findIndex((day) => name.includes(day));
    let date: string;
    if (weekday >= 0) {
      date = previous?.date ?? calendarDayEt(issuedAt);
      while (new Date(`${date}T12:00:00Z`).getUTCDay() !== weekday) date = addDays(date, 1);
    } else if (/today|this (morning|afternoon)/.test(name)) date = calendarDayEt(issuedAt);
    else if (night) date = previous?.date ?? forecastDayKey(issuedAt);
    else date = previous ? addDays(previous.date, 1) : calendarDayEt(issuedAt);
    slots.push({ date, night });
  }
  return slots;
}

/** Table-style bulletins (Mohawk and Hudson valley) as one line per period, weather first. */
function bandText(fields: Record<string, string | null>): string {
  const left = new Map(Object.entries(fields).filter((e): e is [string, string] => e[1] !== null));
  const take = (key: string) => {
    const value = left.get(key);
    left.delete(key);
    return value ? `${value.charAt(0).toLowerCase()}${value.slice(1).replace(/\bTO\b/g, 'to')}` : null;
  };
  const weather = left.get('Weather');
  left.delete('Weather');
  const high = take('Max Temperature');
  const low = take('Min Temperature');
  const wind = take('Wind');
  // Detail the chart already has, or that says nothing is happening.
  left.delete('Average Dew Points');
  left.delete('Minimum Humidity');
  if (/^no\b/i.test(left.get('Lightning') ?? '')) left.delete('Lightning');
  return [
    weather,
    high && `High ${high}`,
    low && `Low ${low}`,
    wind && `Wind ${wind}`,
    ...[...left.keys()].map((key) => `${key}: ${take(key)}`),
  ]
    .filter(Boolean)
    .map((part) => `${part}.`)
    .join(' ');
}

function recPeriods(section: RecSection): { name: string; text: string }[] {
  return [
    ...section.bands.map((band) => ({ name: band.label, text: bandText(band.fields) })),
    ...section.periods.map((p) => ({ name: p.name, text: p.text.replace(/\s*\n\s*/g, ' ') })),
  ];
}

/** "Recreation forecast for summits above 4000 feet in ..." -> "Summits above 4000 feet in ...". */
function recArea(title: string): string {
  const rest = (tidyLabel(title) ?? '').replace(/^(the\s+)?(recreation(al)?\s+)?forecast for\s+/i, '').replace(/\s+recreational forecast\b/i, '');
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

/** "Summits above 4000 feet", "Top of Mount Katahdin": not what a town below them gets. */
const SUMMIT_AREA = /summit|\btop of\b|elevations? (above|between)/i;

type Place = { name: string; elevationFt?: number | null; isBase?: boolean };

type Mountain = NonNullable<ForecastWords['mountain']> & { periods: { name: string; text: string }[] };

function mountainForecast(
  place: Place,
  mtnPoint: SourceResult<MtnPointBundle> | null | undefined,
  rec: SourceResult<RecPlaceSlice>[] | null | undefined,
): Mountain | null {
  const point = mtnPoint?.status !== 'error' ? mtnPoint?.data : null;
  if (mtnPoint?.issuedAt && point?.standard?.narratives.length) {
    const feet = point.standard.elevationFt ?? point.enhanced?.elevationFt ?? null;
    const name = point.pointName ?? place.name;
    return {
      label: feet === null ? name : `${name}, ${feet.toLocaleString('en-US')} ft`,
      office: point.office,
      issuedAt: mtnPoint.issuedAt,
      status: mtnPoint.status,
      sourceUrl: mtnPoint.sourceUrl,
      periods: point.standard.narratives,
    };
  }
  const [band] = pickRecBandForPlace(rec, place.elevationFt);
  if (!band?.data || !band.issuedAt) return null;
  return {
    label: recArea(band.data.matchedSectionTitle),
    office: band.data.office,
    issuedAt: band.issuedAt,
    status: band.status,
    sourceUrl: band.sourceUrl,
    periods: recPeriods(band.data.section),
  };
}

/**
 * The written forecast in the card's header. The forecasters' mountain text comes first; the general
 * forecast only fills days it leaves out of the first three. Periods already over are dropped, so
 * an old bulletin never shows yesterday's "Tonight".
 */
export function buildForecastWords(input: {
  place: Place;
  baseline: BaselineForecast | null;
  mtnPoint?: SourceResult<MtnPointBundle> | null;
  rec?: SourceResult<RecPlaceSlice>[] | null;
  nowMs?: number;
}): ForecastWords {
  const now = slotOrder(slotOf(input.nowMs ?? Date.now()));
  const general = (input.baseline?.forecastPeriods ?? [])
    .filter((p) => p.detailedForecast)
    .map((p) => ({ slot: slotOf(p.startTime), name: p.name, text: p.detailedForecast ?? '', general: true }))
    .filter((p) => slotOrder(p.slot) >= now);

  const source = mountainForecast(input.place, input.mtnPoint, input.rec);
  const slots = source ? datePeriods(source.periods.map((p) => p.name), source.issuedAt) : [];
  const mountain = (source?.periods ?? [])
    .map((p, i) => ({ slot: slots[i], name: tidyLabel(p.name) ?? p.name, text: p.text, general: false }))
    .filter((p) => slotOrder(p.slot) >= now);

  const strip = ({ slot, ...p }: (typeof general)[number]): ForecastWordsPeriod => ({ key: slotKey(slot), ...p });

  const mountainCredit = source && {
    label: source.label,
    office: source.office,
    issuedAt: source.issuedAt,
    status: source.status,
    sourceUrl: source.sourceUrl,
  };

  if (input.place.isBase && source && mountain.length > 0 && SUMMIT_AREA.test(source.label)) {
    const above = new Map(mountain.map((p) => [slotKey(p.slot), p.text]));
    const periods = general
      .filter((p, i) => i < MIN_PERIODS || above.has(slotKey(p.slot)))
      .map((p) => ({ ...strip(p), above: above.get(slotKey(p.slot)) }));
    return { mountain: mountainCredit, periods };
  }

  const covered = new Set(mountain.map((p) => slotKey(p.slot)));
  const all = [...mountain, ...general.filter((p) => !covered.has(slotKey(p.slot)))].sort((a, b) =>
    slotOrder(a.slot).localeCompare(slotOrder(b.slot)),
  );
  const periods = all
    .filter((p, i) => i < MIN_PERIODS || !p.general)
    .map(strip);

  if (!mountainCredit || !periods.some((p) => !p.general)) return { mountain: null, periods };
  return { mountain: mountainCredit, periods };
}
