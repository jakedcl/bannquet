import { buildSourceResult, cachedSourceRead, fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import type { NwsStationLatest } from '@/lib/mountain-weather/mansfield-types';
import { parseNwsStationRecent } from '@/lib/mountain-weather/parse/nws-station-latest';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';

export function nwsStationSourceDef(stationId: string): SourceDef {
  const slug = stationId.toLowerCase();
  return {
    id: `nws-station-${slug}`,
    org: 'National Weather Service',
    kind: 'measured',
    terms: 'reuse-ok',
    url: `https://api.weather.gov/stations/${encodeURIComponent(stationId)}/observations?limit=6`,
    ttlSeconds: 600,
    expectedEveryHours: 1,
  };
}

const readerCache = new Map<string, () => Promise<SourceResult<NwsStationLatest>>>();

function loadFactory(stationId: string): () => Promise<SourceResult<NwsStationLatest>> {
  const def = nwsStationSourceDef(stationId);
  const url = def.url;
  return async (): Promise<SourceResult<NwsStationLatest>> => {
    const options = { accept: 'application/geo+json, application/ld+json' };
    let fetched = await fetchSourceBody(url, 8_000, options);
    // One quick retry for a timeout or a server hiccup. A 404 or other 4xx is a real answer.
    if (!fetched.ok && (fetched.httpStatus == null || fetched.httpStatus === 429 || fetched.httpStatus >= 500)) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      fetched = await fetchSourceBody(url, 8_000, options);
    }
    if (!fetched.ok && fetched.httpStatus === 404) {
      return {
        status: 'not-in-issuance',
        data: null,
        issuedAt: null,
        validFrom: null,
        validTo: null,
        sourceUrl: fetched.sourceUrl,
        error: 'No latest observation published for this station (HTTP 404)',
      };
    }
    const base = buildSourceResult({
      fetched,
      parse: (text) => parseNwsStationRecent(text),
      issuedAt: fetched.ok ? fetched.issuedAt : null,
    });
    // The observation list has no Last-Modified header; the newest report's time is its issue time.
    if (base.data?.timestamp) base.issuedAt = base.data.timestamp;
    if (base.status === 'error' || !base.data) return base;

    // No stale status here: how old is too old is one table (freshness-cutoffs.ts), applied by the live list, which
    // greys an old report with its age and drops it at the drop cutoff. A 2 h report is shown greyed, not hidden.
    return base;
  };
}

export function readNwsStationLatest(stationId: string): Promise<SourceResult<NwsStationLatest>> {
  let reader = readerCache.get(stationId);
  if (!reader) {
    const def = nwsStationSourceDef(stationId);
    const load = loadFactory(stationId);
    reader = cachedSourceRead({
      cacheKey: [def.id, 'recent-v3'],
      def,
      read: load,
    });
    readerCache.set(stationId, reader);
  }
  return reader();
}