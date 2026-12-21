function mphOf(text: string | null | undefined): number | null {
  if (!text) return null;
  const numbers = text.match(/\d+(\.\d+)?/g);
  if (!numbers) return null;
  return Math.max(...numbers.map(Number));
}
import type { ForecastSnippet, GridExtras, GridValueSample } from '@/types/weather';
import type { PlaceSkyData } from '@/lib/mountain-weather/sky-types';

export type DayPart = 'am' | 'pm' | 'night';

export type MatrixMode = '6day' | '48hr';

export type ForecastMatrixColumn = {
  key: string;
  dayKey: string;
  dayLabel: string;
  part?: DayPart;
  timeLabel?: string;
  headerGroupKey: string;
};

export type ForecastMatrixCell = {
  shortForecast: string | null;
  conditionLabel: string;
  isDaytime: boolean | null;
  skyCover: number | null;
  ceilingFt: number | null;
  windMph: number | null;
  windDir: string | null;
  gustMph: number | null;
  snowIn: number | null;
  rainIn: number | null;
  precipPct: number | null;
  tempF: number | null;
  feelsF: number | null;
  sunrise: string | null;
  sunset: string | null;
};

const ET = 'America/New_York';

export function hourEt(iso: string): number {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: ET, hour: 'numeric', hour12: false }).formatToParts(
    new Date(iso),
  );
  return Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
}

export function etDateKey(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: ET,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(iso));
  const y = parts.find((p) => p.type === 'year')?.value ?? '';
  const m = parts.find((p) => p.type === 'month')?.value ?? '';
  const day = parts.find((p) => p.type === 'day')?.value ?? '';
  return `${y}-${m}-${day}`;
}

export function dayPartEt(iso: string): DayPart {
  const h = hourEt(iso);
  if (h >= 6 && h < 12) return 'am';
  if (h >= 12 && h < 18) return 'pm';
  return 'night';
}

export function dayHeaderLabel(iso: string): string {
  const d = new Date(iso);
  const wd = d.toLocaleDateString('en-US', { timeZone: ET, weekday: 'short' });
  const day = d.toLocaleDateString('en-US', { timeZone: ET, day: 'numeric' });
  return `${wd} ${day}`;
}

export function threeHourTimeLabel(iso: string): string {
  return new Date(iso)
    .toLocaleString('en-US', { timeZone: ET, hour: 'numeric' })
    .replace(' AM', 'A')
    .replace(' PM', 'P');
}

export function windSpeedTier(mph: number | null): 'calm' | 'moderate' | 'strong' | 'severe' | null {
  if (mph == null || !Number.isFinite(mph)) return null;
  if (mph < 20) return 'calm';
  if (mph < 40) return 'moderate';
  if (mph < 60) return 'strong';
  return 'severe';
}

export function tempTier(f: number | null): 'polar' | 'freeze' | 'cool' | 'mild' | null {
  if (f == null || !Number.isFinite(f)) return null;
  if (f < 10) return 'polar';
  if (f < 33) return 'freeze';
  if (f < 56) return 'cool';
  return 'mild';
}

export function chillTier(f: number | null): 'extreme' | 'cold' | 'cool' | 'mild' | null {
  if (f == null || !Number.isFinite(f)) return null;
  if (f < -15) return 'extreme';
  if (f < 10) return 'cold';
  if (f < 33) return 'cool';
  return 'mild';
}

export function shortConditionLabel(text: string | null | undefined): string {
  if (!text?.trim()) return '—';
  let s = text.trim();
  s = s.replace(/^Chance\s+/i, '');
  s = s.replace(/^Slight\s+/i, '');
  s = s.replace(/Showers$/i, 'shwrs');
  s = s.replace(/Thunderstorms?$/i, 't-storms');
  if (s.length > 22) s = `${s.slice(0, 20).trim()}…`;
  return s;
}

function valueAtSamples(samples: GridValueSample[] | undefined, iso: string): number | null {
  if (!samples?.length) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  let best: GridValueSample | null = null;
  let bestDiff = Infinity;
  for (const s of samples) {
    const st = Date.parse(s.validTime);
    if (Number.isNaN(st)) continue;
    const diff = Math.abs(st - t);
    if (diff < bestDiff && diff <= 90 * 60 * 1000) {
      bestDiff = diff;
      best = s;
    }
  }
  return best?.value ?? null;
}

function sumSamplesInRange(samples: GridValueSample[] | undefined, starts: string[]): number | null {
  if (!starts.length) return null;
  let sum = 0;
  let any = false;
  for (const iso of starts) {
    const v = valueAtSamples(samples, iso);
    if (v != null && v > 0) {
      sum += v;
      any = true;
    }
  }
  return any ? sum : null;
}

function avgSamples(samples: GridValueSample[] | undefined, starts: string[]): number | null {
  const vals: number[] = [];
  for (const iso of starts) {
    const v = valueAtSamples(samples, iso);
    if (v != null) vals.push(v);
  }
  if (vals.length === 0) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function minSample(samples: GridValueSample[] | undefined, starts: string[]): number | null {
  const vals: number[] = [];
  for (const iso of starts) {
    const v = valueAtSamples(samples, iso);
    if (v != null && v > 0) vals.push(v);
  }
  if (vals.length === 0) return null;
  return Math.min(...vals);
}

function feelsAt(extras: GridExtras | null | undefined, iso: string): number | null {
  const chill = valueAtSamples(extras?.windChill, iso);
  if (chill != null) return chill;
  return valueAtSamples(extras?.apparentTemperature, iso);
}

function aggregateBucket(
  periods: ForecastSnippet[],
  part: DayPart | null,
  extras: GridExtras | null | undefined,
): ForecastMatrixCell {
  if (periods.length === 0) {
    return emptyCell();
  }
  const starts = periods.map((p) => p.startTime);
  const precipLeader = periods.reduce(
    (best, p) => ((p.precipChance ?? 0) > (best.precipChance ?? 0) ? p : best),
    periods[0],
  );
  const winds = periods.map((p) => ({ p, mph: mphOf(p.windSpeed) }));
  const windLeader = winds.reduce(
    (best, cur) => ((cur.mph ?? 0) > (best.mph ?? 0) ? cur : best),
    winds[0],
  );
  const temps = periods.map((p) => p.temperature);
  const tempF =
    part === 'night' ? Math.min(...temps) : Math.max(...temps);
  const feelsVals = starts.map((iso) => feelsAt(extras, iso)).filter((v): v is number => v != null);
  const feelsF = feelsVals.length ? Math.min(...feelsVals) : null;
  const snow = sumSamplesInRange(extras?.snowfallAmount, starts);
  const rain = sumSamplesInRange(extras?.quantitativePrecipitation, starts);
  const precipPct = Math.max(...periods.map((p) => p.precipChance ?? 0).filter((n) => n != null));
  const sky = avgSamples(extras?.skyCover, starts);
  const ceiling = minSample(extras?.ceilingHeight, starts);
  const gusts = periods.map((p) => mphOf(p.windGust)).filter((v): v is number => v != null);

  return {
    shortForecast: precipLeader.shortForecast ?? null,
    conditionLabel: shortConditionLabel(precipLeader.shortForecast),
    isDaytime: precipLeader.isDaytime ?? null,
    skyCover: sky,
    ceilingFt: ceiling,
    windMph: windLeader.mph,
    windDir: windLeader.p.windDirection ?? null,
    gustMph: gusts.length ? Math.max(...gusts) : null,
    snowIn: snow,
    rainIn: rain,
    precipPct: precipPct > 0 ? precipPct : periods.some((p) => p.precipChance != null) ? precipPct : null,
    tempF,
    feelsF,
    sunrise: null,
    sunset: null,
  };
}

function emptyCell(): ForecastMatrixCell {
  return {
    shortForecast: null,
    conditionLabel: '—',
    isDaytime: null,
    skyCover: null,
    ceilingFt: null,
    windMph: null,
    windDir: null,
    gustMph: null,
    snowIn: null,
    rainIn: null,
    precipPct: null,
    tempF: null,
    feelsF: null,
    sunrise: null,
    sunset: null,
  };
}

export function build48hrColumns(periods: ForecastSnippet[], nowMs = Date.now()): ForecastMatrixColumn[] {
  const cols: ForecastMatrixColumn[] = [];
  let lastPick = -Infinity;
  for (const p of periods) {
    const t = Date.parse(p.startTime);
    if (Number.isNaN(t) || t < nowMs) continue;
    if (cols.length === 0 || t - lastPick >= 3 * 3600 * 1000 - 60_000) {
      const dayKey = etDateKey(p.startTime);
      cols.push({
        key: p.startTime,
        dayKey,
        dayLabel: dayHeaderLabel(p.startTime),
        timeLabel: threeHourTimeLabel(p.startTime),
        headerGroupKey: dayKey,
      });
      lastPick = t;
      if (cols.length >= 16) break;
    }
  }
  return cols;
}

export function build6DayColumns(periods: ForecastSnippet[], nowMs = Date.now(), dayCount = 6): ForecastMatrixColumn[] {
  const dayKeys: string[] = [];
  const seen = new Set<string>();
  for (const p of periods) {
    if (Date.parse(p.startTime) < nowMs - 3600_000) continue;
    const dk = etDateKey(p.startTime);
    if (!seen.has(dk)) {
      seen.add(dk);
      dayKeys.push(dk);
      if (dayKeys.length >= dayCount) break;
    }
  }
  const cols: ForecastMatrixColumn[] = [];
  for (const dk of dayKeys) {
    const sample = periods.find((p) => etDateKey(p.startTime) === dk);
    const dayLabel = sample ? dayHeaderLabel(sample.startTime) : dk;
    for (const part of ['am', 'pm', 'night'] as DayPart[]) {
      cols.push({
        key: `${dk}-${part}`,
        dayKey: dk,
        dayLabel,
        part,
        headerGroupKey: dk,
      });
    }
  }
  return cols;
}

function periodsFor6DayBucket(periods: ForecastSnippet[], dayKey: string, part: DayPart): ForecastSnippet[] {
  return periods.filter((p) => etDateKey(p.startTime) === dayKey && dayPartEt(p.startTime) === part);
}

function periodsFor48hrColumn(periods: ForecastSnippet[], colStart: string, nextStart: string | null): ForecastSnippet[] {
  const start = Date.parse(colStart);
  const end = nextStart ? Date.parse(nextStart) : start + 3 * 3600_000;
  return periods.filter((p) => {
    const t = Date.parse(p.startTime);
    return t >= start && t < end;
  });
}

export function buildMatrixCells(
  mode: MatrixMode,
  columns: ForecastMatrixColumn[],
  periods: ForecastSnippet[],
  extras: GridExtras | null | undefined,
): ForecastMatrixCell[] {
  return columns.map((col, index) => {
    if (mode === '6day' && col.part) {
      return aggregateBucket(periodsFor6DayBucket(periods, col.dayKey, col.part), col.part, extras);
    }
    const next = columns[index + 1]?.key;
    const bucket = periodsFor48hrColumn(periods, col.key, next ?? null);
    return aggregateBucket(bucket, null, extras);
  });
}

export function sunEventsForDay(sky: PlaceSkyData | null | undefined, dayKey: string): { sunrise: string | null; sunset: string | null } {
  const day = sky?.days.find((d) => d.dateEt === dayKey);
  if (!day) return { sunrise: null, sunset: null };
  const rise = day.sunEvents.find((e) => /rise/i.test(e.phen))?.display ?? null;
  const set = day.sunEvents.find((e) => /set/i.test(e.phen) && !/rise/i.test(e.phen))?.display ?? null;
  return { sunrise: rise, sunset: set };
}

export function matrixCeilingRowVisible(extras: GridExtras | null | undefined, cells: ForecastMatrixCell[]): boolean {
  if (!extras?.ceilingHeight?.length) return false;
  return cells.some((c) => c.ceilingFt != null);
}

export function matrixRowHasSkyCover(cells: ForecastMatrixCell[]): boolean {
  return cells.some((c) => c.skyCover != null);
}

export function matrixRowHasFeels(cells: ForecastMatrixCell[]): boolean {
  return cells.some((c) => c.feelsF != null);
}

export function matrixRowHasSnow(cells: ForecastMatrixCell[]): boolean {
  return cells.some((c) => c.snowIn != null && c.snowIn > 0);
}

export function matrixRowHasRain(cells: ForecastMatrixCell[]): boolean {
  return cells.some((c) => c.rainIn != null && c.rainIn > 0);
}

export function matrixRowHasPrecipPct(cells: ForecastMatrixCell[]): boolean {
  return cells.some((c) => c.precipPct != null && c.precipPct > 0);
}
