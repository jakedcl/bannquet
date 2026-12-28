import { cachedSourceRead } from '@/lib/mountain-weather/fetch-source';
import { readGribPoints } from '@/lib/mountain-weather/grib2';
import { mapPool } from '@/lib/mountain-weather/load-pool';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';
import { nwsApiFetch } from '@/lib/nws-api-fetch';
import type { GridSpan, ModelAmounts } from '@/types/weather';

/**
 * National Blend of Models snow and water amounts for every mountain place, for the days past the
 * end of the NWS forecast (NWS gives amounts about three days out). The files are maps of the whole
 * country, so one read takes all places at once and only the few numbers they need are kept.
 */
export const NBM_AMOUNTS_DEF: SourceDef = {
  id: 'nbm-amounts',
  org: 'NOAA National Blend of Models',
  kind: 'modeled',
  terms: 'reuse-ok',
  url: 'https://noaa-nbm-grib2-pds.s3.amazonaws.com/',
  ttlSeconds: 3 * 3600,
  expectedEveryHours: 6,
};

export const NBM_PAGE_URL = 'https://vlab.noaa.gov/web/mdl/nbm';

const HOUR_MS = 3_600_000;
const STEP_HOURS = 6;
/** First and last forecast hours read: from inside the NWS amounts to past the chart's seventh day. */
const FIRST_HOUR = 54;
const LAST_HOUR = 192;
/** Runs with 6-hour amounts start at 00, 06, 12 and 18 UTC and are complete about an hour later. */
const RUN_DELAY_MS = 75 * 60_000;
const STEP_POOL = 5;
const TIMEOUT_MS = 12_000;
/** A run older than this is not shown. */
const MAX_RUN_AGE_MS = 36 * HOUR_MS;

const MM_PER_INCH = 25.4;
const INCHES_PER_METER = 39.3701;

type NbmTable = { runAt: string; places: Record<string, { snowIn: GridSpan[]; waterIn: GridSpan[] }> };

/** The newest runs that should be complete, newest first. */
export function nbmRunCandidates(nowMs: number, count = 3): number[] {
  const newest = Math.floor((nowMs - RUN_DELAY_MS) / (STEP_HOURS * HOUR_MS)) * STEP_HOURS * HOUR_MS;
  return Array.from({ length: count }, (_, i) => newest - i * STEP_HOURS * HOUR_MS);
}

function stepUrl(runMs: number, hour: number): string {
  const iso = new Date(runMs).toISOString();
  const day = iso.slice(0, 10).replaceAll('-', '');
  const cycle = iso.slice(11, 13);
  return `${NBM_AMOUNTS_DEF.url}blend.${day}/${cycle}/core/blend.t${cycle}z.core.f${String(hour).padStart(3, '0')}.co.grib2`;
}

/** Byte range of one 6-hour amount in a step's file, from its `.idx` listing. */
export function nbmByteRange(idx: string, field: 'APCP' | 'ASNOW', hour: number): string | null {
  const lines = idx.trim().split('\n').map((line) => line.split(':'));
  const at = lines.findIndex(
    (l) => l[3] === field && l[4] === 'surface' && l[5] === `${hour - STEP_HOURS}-${hour} hour acc fcst` && !l[6]?.trim(),
  );
  if (at < 0) return null;
  const end = lines[at + 1] ? String(Number(lines[at + 1][1]) - 1) : '';
  return `bytes=${lines[at][1]}-${end}`;
}

async function get(url: string, range?: string): Promise<Response> {
  let failure: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await nwsApiFetch(url, { cache: 'no-store', headers: range ? { Range: range } : {} }, TIMEOUT_MS);
      if (res.status === (range ? 206 : 200)) return res;
      failure = new Error(`NBM HTTP ${res.status}`);
    } catch (err) {
      failure = err;
    }
  }
  throw failure;
}

const round = (value: number, places: number) => Math.round(value * 10 ** places) / 10 ** places;

async function readRun(runMs: number, places: { id: string; lat: number; lng: number }[]): Promise<NbmTable> {
  const hours: number[] = [];
  for (let h = FIRST_HOUR; h <= LAST_HOUR; h += STEP_HOURS) hours.push(h);
  // The last step is written last: no point reading a run that is not finished.
  await get(`${stepUrl(runMs, LAST_HOUR)}.idx`);

  const steps = await mapPool(hours, STEP_POOL, async (hour) => {
    const url = stepUrl(runMs, hour);
    const idx = await (await get(`${url}.idx`)).text();
    const field = async (name: 'APCP' | 'ASNOW') => {
      const range = nbmByteRange(idx, name, hour);
      if (!range) throw new Error(`NBM ${name} missing at hour ${hour}`);
      return readGribPoints(new Uint8Array(await (await get(url, range)).arrayBuffer()), places);
    };
    const [water, snow] = await Promise.all([field('APCP'), field('ASNOW')]);
    return { startMs: runMs + (hour - STEP_HOURS) * HOUR_MS, water, snow };
  });

  const table: NbmTable = { runAt: new Date(runMs).toISOString(), places: {} };
  places.forEach((place, i) => {
    const snowIn: GridSpan[] = [];
    const waterIn: GridSpan[] = [];
    for (const step of steps) {
      const snow = step.snow[i];
      const water = step.water[i];
      if (snow !== null) snowIn.push([step.startMs, STEP_HOURS, round(snow * INCHES_PER_METER, 1)]);
      if (water !== null) waterIn.push([step.startMs, STEP_HOURS, round(water / MM_PER_INCH, 2)]);
    }
    table.places[place.id] = { snowIn, waterIn };
  });
  return table;
}

/** After a failed read, wait before downloading the maps again. */
const RETRY_MS = 10 * 60_000;
let retryAt = 0;

const readNbmTable = cachedSourceRead<NbmTable>({
  // Holds decoded amounts and outlives a deploy: bump the version when the reading or rounding changes.
  cacheKey: [NBM_AMOUNTS_DEF.id, 'all-places-v1'],
  def: NBM_AMOUNTS_DEF,
  read: async (): Promise<SourceResult<NbmTable>> => {
    const base = { validFrom: null, validTo: null, sourceUrl: NBM_PAGE_URL };
    let error = 'No NBM run available';
    if (Date.now() < retryAt) return { ...base, status: 'error', data: null, issuedAt: null, error };
    const places = (await allMountainPlaces()).map(({ id, lat, lng }) => ({ id, lat, lng }));
    for (const runMs of nbmRunCandidates(Date.now())) {
      try {
        const data = await readRun(runMs, places);
        return { ...base, status: 'ok', data, issuedAt: data.runAt };
      } catch (err) {
        error = err instanceof Error ? err.message : String(err);
      }
    }
    retryAt = Date.now() + RETRY_MS;
    return { ...base, status: 'error', data: null, issuedAt: null, error };
  },
});

/** One place's model amounts; an error when there is no recent run. */
export async function readNbmAmounts(placeId: string): Promise<SourceResult<ModelAmounts>> {
  const table = await readNbmTable();
  if (!table.data) return { ...table, data: null };
  const amounts = table.data.places[placeId];
  const runAt = table.data.runAt;
  if (!amounts) return { ...table, status: 'error', data: null, error: 'Place not in the saved NBM amounts yet' };
  if (Date.now() - Date.parse(runAt) > MAX_RUN_AGE_MS) return { ...table, status: 'stale', data: null };
  return { ...table, data: { runAt, ...amounts } };
}
