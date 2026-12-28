import { zonedStamp } from '@/lib/fishing/clock';
import { outsideFetch } from '@/lib/outside-fetch';

const USER_AGENT = 'Bannquet (admin@bannquet.com)';
const APPLICATION = 'bannquet';

export type CoopsDatagetterProduct =
  | 'wind'
  | 'air_temperature'
  | 'air_pressure'
  | 'water_level'
  | 'water_temperature'
  | 'predictions';

type ObservationRow = {
  t?: string;
  v?: string;
  s?: string;
  d?: string;
  dr?: string;
  g?: string;
};

export type CoopsFetchResult<T> =
  | { ok: true; stationId: string; stationName: string; row: T }
  | { ok: false; stationId: string; stationName: string; reason: 'no_data' | 'error' };

export type CoopsScalarReading = {
  value: number;
  at: string;
  atMs: number;
  stale: boolean;
};

export type CoopsWindReading = {
  text: string;
  at: string;
  atMs: number;
  stale: boolean;
};

const STALE_MS = 3 * 60 * 60 * 1000;

/** CO-OPS sends wind in knots when asked for `units=english`; the site shows mph. */
const MPH_PER_KNOT = 1.15078;

export function coopsWindText(row: Pick<ObservationRow, 's' | 'g' | 'dr'>): string | null {
  const speed = knotsToMph(row.s);
  if (speed == null) return null;
  const gust = knotsToMph(row.g);
  const direction = row.dr?.trim();
  const head = direction ? `${direction} ${speed}` : String(speed);
  return gust != null && gust > speed ? `${head} mph, gust ${gust}` : `${head} mph`;
}

function knotsToMph(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.round(parsed * MPH_PER_KNOT) : null;
}

function staleAt(atMs: number, now: number): boolean {
  return now - atMs > STALE_MS;
}

type DatagetterBody = {
  metadata?: { id?: string; name?: string };
  data?: ObservationRow[];
  predictions?: { t?: string; v?: string }[];
  error?: { message?: string };
};

export type CoopsFetchDeps = {
  fetch?: typeof outsideFetch;
  now?: number;
};

async function datagetterJson(
  stationId: string,
  product: CoopsDatagetterProduct,
  extra: Record<string, string>,
  deps: CoopsFetchDeps,
): Promise<DatagetterBody | null> {
  const fetcher = deps.fetch ?? outsideFetch;
  const url = new URL('https://api.tidesandcurrents.noaa.gov/api/prod/datagetter');
  url.searchParams.set('date', 'latest');
  url.searchParams.set('station', stationId);
  url.searchParams.set('product', product);
  url.searchParams.set('units', 'english');
  url.searchParams.set('time_zone', 'lst_ldt');
  url.searchParams.set('format', 'json');
  url.searchParams.set('application', APPLICATION);
  for (const [key, value] of Object.entries(extra)) url.searchParams.set(key, value);
  try {
    const response = await fetcher(url, {
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
      cache: 'no-store',
    });
    if (!response.ok) return null;
    return (await response.json()) as DatagetterBody;
  } catch {
    return null;
  }
}

function lastObservation(body: DatagetterBody | null): ObservationRow | null {
  const rows = body?.data;
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return rows.at(-1) ?? null;
}

export async function fetchCoopsScalar(
  stationId: string,
  product: Exclude<CoopsDatagetterProduct, 'wind' | 'predictions'>,
  extra: Record<string, string>,
  deps: CoopsFetchDeps = {},
): Promise<CoopsFetchResult<CoopsScalarReading>> {
  const now = deps.now ?? Date.now();
  const body = await datagetterJson(stationId, product, extra, deps);
  const name = body?.metadata?.name?.trim() || stationId;
  if (body?.error) return { ok: false, stationId, stationName: name, reason: 'no_data' };
  const row = lastObservation(body);
  if (!row?.t || row.v == null) return { ok: false, stationId, stationName: name, reason: 'no_data' };
  const value = Number(row.v);
  if (!Number.isFinite(value)) return { ok: false, stationId, stationName: name, reason: 'no_data' };
  const atMs = zonedStamp(row.t);
  return {
    ok: true,
    stationId,
    stationName: name,
    row: { value, at: row.t, atMs, stale: staleAt(atMs, now) },
  };
}

export async function fetchCoopsWind(
  stationId: string,
  deps: CoopsFetchDeps = {},
): Promise<CoopsFetchResult<CoopsWindReading>> {
  const now = deps.now ?? Date.now();
  const body = await datagetterJson(stationId, 'wind', {}, deps);
  const name = body?.metadata?.name?.trim() || stationId;
  if (body?.error) return { ok: false, stationId, stationName: name, reason: 'no_data' };
  const row = lastObservation(body);
  const text = row ? coopsWindText(row) : null;
  if (!row?.t || !text) return { ok: false, stationId, stationName: name, reason: 'no_data' };
  const atMs = zonedStamp(row.t);
  return {
    ok: true,
    stationId,
    stationName: name,
    row: { text, at: row.t, atMs, stale: staleAt(atMs, now) },
  };
}

/** Nearest prediction row to an observed lst_ldt stamp (same format as CO-OPS data[].t). */
export function nearestPredictionFeet(
  observedAt: string,
  predictions: { t?: string; v?: string }[],
): number | null {
  if (!observedAt || predictions.length === 0) return null;
  const target = zonedStamp(observedAt);
  if (!Number.isFinite(target)) return null;
  let best: { delta: number; feet: number } | null = null;
  for (const row of predictions) {
    if (!row.t || row.v == null) continue;
    const feet = Number(row.v);
    if (!Number.isFinite(feet)) continue;
    const at = zonedStamp(row.t);
    if (!Number.isFinite(at)) continue;
    const delta = Math.abs(at - target);
    if (!best || delta < best.delta) best = { delta, feet };
  }
  return best?.feet ?? null;
}

export async function fetchCoopsWaterLevelObserved(
  stationId: string,
  deps: CoopsFetchDeps = {},
): Promise<CoopsFetchResult<CoopsScalarReading>> {
  return fetchCoopsScalar(stationId, 'water_level', { datum: 'MLLW' }, deps);
}

export async function fetchCoopsPredictionsNear(
  stationId: string,
  observedAt: string,
  deps: CoopsFetchDeps = {},
): Promise<number | null> {
  const body = await datagetterJson(stationId, 'predictions', { datum: 'MLLW' }, deps);
  if (body?.error) return null;
  const rows = body?.predictions ?? [];
  return nearestPredictionFeet(observedAt, rows);
}