import { cachedSourceRead, buildSourceResult, fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import { MOUNTAIN_WFO_CODES } from '@/lib/mountain-weather/nws-office';
import { parseIemLsrSnowGeoJson } from '@/lib/mountain-weather/parse/iem-lsr';
import type { IemLsrSnowEvent } from '@/lib/mountain-weather/snow-types';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';

function windowIso(): { sts: string; ets: string } {
  const ets = new Date();
  const sts = new Date(ets.getTime() - 14 * 24 * 60 * 60 * 1000);
  return { sts: sts.toISOString().replace(/\.\d{3}Z$/, 'Z'), ets: ets.toISOString().replace(/\.\d{3}Z$/, 'Z') };
}

/**
 * The last 14 days of storm reports from every office we cover, in one request, so a place near an office boundary
 * gets its neighbour's reports too. The parameter is `wfos`: IEM ignores `wfo` and sends the whole country, cut off
 * at 10,000 rows, which silently drops local reports.
 */
export function iemLsrSnowSourceDef(): SourceDef {
  const { sts, ets } = windowIso();
  return {
    id: 'iem-lsr-snow',
    org: 'Iowa Environmental Mesonet',
    kind: 'measured',
    terms: 'reuse-ok',
    url: `https://mesonet.agron.iastate.edu/geojson/lsr.py?wfos=${MOUNTAIN_WFO_CODES.join(',')}&sts=${sts}&ets=${ets}`,
    ttlSeconds: 1800,
    expectedEveryHours: 6,
    season: 'winter',
  };
}

export const readIemLsrSnow: () => Promise<SourceResult<IemLsrSnowEvent[]>> = cachedSourceRead({
  cacheKey: ['iem-lsr-snow', 'wfos-corrections-v1'],
  def: iemLsrSnowSourceDef(),
  // The URL is built on each read, so a long-running server keeps asking for the newest reports.
  read: async () =>
    buildSourceResult({ fetched: await fetchSourceBody(iemLsrSnowSourceDef().url), parse: parseIemLsrSnowGeoJson }),
});
