/**
 * Human labels for NDFD Northeast sector periods 1–3.
 * Sources: digital.weather.gov NDFD element metadata (vtdesc / vtdiff), and MDL
 * graphical.weather.gov sector timing (cwms_config element types + javascript/util.js
 * hours arrays + main.js getnewimg_daily rank rules for imageperiod 0).
 */

const ET = 'America/New_York';

export const NDFD_NE_PERIOD_PRODUCT_IDS = new Set([
  'ndfd-ne-snowamt',
  'ndfd-ne-windgust',
  'ndfd-ne-windspd',
  'ndfd-ne-qpf',
  'ndfd-ne-mint',
  'ndfd-ne-maxt',
  'ndfd-ne-wx',
  'ndfd-ne-iceaccum',
]);

type NdfdElementKind = 'six_hour' | 'three_hour' | 'max_temp' | 'min_temp';

const KIND_BY_PRODUCT: Record<string, NdfdElementKind> = {
  'ndfd-ne-snowamt': 'six_hour',
  'ndfd-ne-qpf': 'six_hour',
  'ndfd-ne-windgust': 'three_hour',
  'ndfd-ne-windspd': 'three_hour',
  'ndfd-ne-wx': 'three_hour',
  'ndfd-ne-maxt': 'max_temp',
  'ndfd-ne-mint': 'min_temp',
  'ndfd-ne-iceaccum': 'six_hour',
};

export function isNdfdNePeriodProduct(productId: string): boolean {
  return NDFD_NE_PERIOD_PRODUCT_IDS.has(productId);
}

function parseRef(referenceIso: string): Date | null {
  const d = new Date(referenceIso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Weekday + clock in Eastern, e.g. "Wed 7 AM". */
export function formatEtWeekdayTime(d: Date): string {
  const wd = d.toLocaleString('en-US', { timeZone: ET, weekday: 'short' });
  const tm = d
    .toLocaleString('en-US', { timeZone: ET, hour: 'numeric', hour12: true })
    .replace(/\u202f/g, ' ')
    .replace(' AM', ' AM')
    .replace(' PM', ' PM');
  return `${wd} ${tm}`;
}

function formatEtDayLabel(d: Date): string {
  return d.toLocaleString('en-US', { timeZone: ET, weekday: 'short', month: 'short', day: 'numeric' });
}

/** UTC day floor for the given instant. */
function utcDayStart(d: Date): Date {
  const out = new Date(d);
  out.setUTCHours(0, 0, 0, 0);
  return out;
}

/**
 * MDL util.js hours array for the daily table at imageperiod 0.
 * UTC hour >= 12 uses the "day period" array; otherwise the "night period" array.
 */
function mdLHoursArray(utcHour: number): number[] {
  return utcHour >= 12 ? [12, 15, 18, 21, 0, 3, 6, 9] : [0, 3, 6, 9, 12, 15, 18, 21];
}

function utcInstantOnDay(dayUtc: Date, hour: number, previousHour: number | null): Date {
  const out = new Date(dayUtc);
  out.setUTCHours(hour, 0, 0, 0);
  if (previousHour != null && hour < previousHour) {
    out.setUTCDate(out.getUTCDate() + 1);
  }
  return out;
}

/** NDFD 6-hour amount ending at rank r (type 6), first period ends at hours[2] on the sector daily table. */
function sixHourEndingUtc(rank: number, ref: Date): Date {
  const hours = mdLHoursArray(ref.getUTCHours());
  const firstEndHour = hours[2]!;
  const firstEnd = utcInstantOnDay(utcDayStart(ref), firstEndHour, hours[1]);
  return new Date(firstEnd.getTime() + (rank - 1) * 6 * 3_600_000);
}

/** NDFD field valid at rank r (type 3), ranks 1–3 = first three columns on the sector daily table. */
function threeHourValidUtc(rank: number, ref: Date): Date {
  const hours = mdLHoursArray(ref.getUTCHours());
  const h = hours[rank - 1];
  if (h == null) throw new Error('rank out of range');
  const prev = rank > 1 ? hours[rank - 2]! : null;
  return utcInstantOnDay(utcDayStart(ref), h, prev);
}

/** Calendar day in Eastern for rank r of a 24-hour MinT / MaxT graphic (type 12). */
function etDayForTempRank(rank: number, ref: Date): Date {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: ET,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(ref);
  const y = Number(parts.find((p) => p.type === 'year')?.value);
  const m = Number(parts.find((p) => p.type === 'month')?.value);
  const d = Number(parts.find((p) => p.type === 'day')?.value);
  const noonUtc = new Date(Date.UTC(y, m - 1, d, 17, 0, 0, 0));
  return new Date(noonUtc.getTime() + (rank - 1) * 24 * 3_600_000);
}

function labelForRank(productId: string, rank: number, ref: Date): { dropdown: string; detail: string } | null {
  const kind = KIND_BY_PRODUCT[productId];
  if (!kind || rank < 1 || rank > 3) return null;

  if (kind === 'six_hour') {
    const end = sixHourEndingUtc(rank, ref);
    const start = new Date(end.getTime() - 6 * 3_600_000);
    const dropdown = `${formatEtWeekdayTime(start)} – ${formatEtWeekdayTime(end)}`;
    const amount =
      productId === 'ndfd-ne-qpf' ? 'liquid precipitation' : productId === 'ndfd-ne-snowamt' ? 'snow' : 'precipitation';
    const detail = `NDFD rank ${rank}: 6 hours of ${amount} ending at ${formatEtWeekdayTime(end)} ET (per NDFD “6 hours ending at” and MDL sector daily table).`;
    return { dropdown, detail };
  }

  if (kind === 'three_hour') {
    const at = threeHourValidUtc(rank, ref);
    const dropdown = formatEtWeekdayTime(at);
    const el =
      productId === 'ndfd-ne-wx'
        ? 'weather type'
        : productId === 'ndfd-ne-windgust'
          ? 'wind gust'
          : 'wind speed';
    const detail = `NDFD rank ${rank}: ${el} valid at ${formatEtWeekdayTime(at)} ET (per NDFD “Valid at” and 3-hourly MDL sector columns).`;
    return { dropdown, detail };
  }

  if (kind === 'max_temp') {
    const day = etDayForTempRank(rank, ref);
    const dropdown = `${formatEtDayLabel(day)} daytime high`;
    const detail = `NDFD rank ${rank}: daytime high for ${formatEtDayLabel(day)} ET (per NDFD “Daytime High for” 24-hour periods).`;
    return { dropdown, detail };
  }

  if (kind === 'min_temp') {
    const day = etDayForTempRank(rank, ref);
    const dropdown = `${formatEtDayLabel(day)} nighttime low`;
    const detail = `NDFD rank ${rank}: nighttime low for ${formatEtDayLabel(day)} ET (per NDFD “Nighttime Low for” 24-hour periods).`;
    return { dropdown, detail };
  }

  return null;
}

export function ndfdNePeriodOptionLabels(
  productId: string,
  referenceIso: string | null | undefined,
): Record<string, string> {
  const ref = referenceIso ? parseRef(referenceIso) : null;
  if (!ref || !isNdfdNePeriodProduct(productId)) return {};
  const out: Record<string, string> = {};
  for (const rank of [1, 2, 3]) {
    const labeled = labelForRank(productId, rank, ref);
    out[String(rank)] = labeled?.dropdown ?? `Rank ${rank} (time not published)`;
  }
  return out;
}

export function ndfdNePeriodTimingNote(
  productId: string,
  period: number,
  referenceIso: string | null | undefined,
): string | null {
  if (!isNdfdNePeriodProduct(productId)) return null;
  const ref = referenceIso ? parseRef(referenceIso) : null;
  if (!ref) {
    return 'This forecast period’s time window could not be determined from published NDFD rules; check the official product page.';
  }
  const labeled = labelForRank(productId, period, ref);
  if (!labeled) {
    return 'This forecast period’s time window could not be determined from published NDFD rules; check the official product page.';
  }
  return `${labeled.detail} Labels follow graphic ranks 1–3 and use the graphic’s last-updated time as the reference instant.`;
}