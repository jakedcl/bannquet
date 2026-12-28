import { unstable_cache } from 'next/cache';
import { nwsApiFetch } from '@/lib/nws-api-fetch';
import { savedTooLongAgo } from '@/lib/bounded-cache';
import { rememberTtl } from '@/lib/ttl-memo';
import { logMountainWeatherSourceError } from '@/lib/mountain-weather/log-source-error';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';

const USER_AGENT = 'Bannquet-Weather-App (admin@bannquet.com)';

type FetchOk = {
  ok: true;
  text: string;
  issuedAt: string | null;
  /** HTTP Date header when present, else fetch wall time (UTC). */
  fetchedAt?: string;
  httpStatus?: number;
  sourceUrl: string;
};
type FetchErr = { ok: false; error: string; httpStatus?: number | null; sourceUrl: string };

export async function fetchSourceBody(
  url: string,
  timeoutMs = 8_000,
  options?: { accept?: string },
): Promise<FetchOk | FetchErr> {
  try {
    const response = await nwsApiFetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: options?.accept ?? 'application/json, application/geo+json, application/xml, text/plain, */*',
      },
      // Bypass the Next Data Cache. TTL lives on unstable_cache (and the
      // in-process memo in cachedSourceRead). revalidate: 0 still recorded
      // cache-get/cache-set Observability events.
      cache: 'no-store',
    }, timeoutMs);
    const sourceUrl = response.url || url;
    if (!response.ok) {
      // HTTP failures are already logged by outsideFetch.
      const errMsg = `HTTP ${response.status}`;
      return { ok: false, error: errMsg, httpStatus: response.status, sourceUrl };
    }
    const text = await response.text();
    const issuedAt = response.headers.get('last-modified');
    const dateHdr = response.headers.get('date');
    const fetchedAt = dateHdr ? new Date(dateHdr).toISOString() : new Date().toISOString();
    return { ok: true, text, issuedAt, fetchedAt, httpStatus: response.status, sourceUrl };
  } catch (err) {
    // Network/timeout failures are already logged by outsideFetch.
    const errMsg = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      error: errMsg,
      httpStatus: null,
      sourceUrl: url,
    };
  }
}

export function buildSourceResult<T>(input: {
  fetched: FetchOk | FetchErr;
  parse: (text: string) => T;
  issuedAt?: string | null;
}): SourceResult<T> {
  if (!input.fetched.ok) {
    return {
      status: 'error',
      data: null,
      issuedAt: null,
      validFrom: null,
      validTo: null,
      sourceUrl: input.fetched.sourceUrl,
      error: input.fetched.error,
    };
  }
  try {
    const data = input.parse(input.fetched.text);
    const issuedAt = input.issuedAt ?? input.fetched.issuedAt;
    return {
      status: 'ok',
      data,
      issuedAt,
      validFrom: null,
      validTo: null,
      sourceUrl: input.fetched.sourceUrl,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    const errMsg = `Source data could not be parsed: ${detail}`;
    logMountainWeatherSourceError('parse', input.fetched.sourceUrl, errMsg);
    return {
      status: 'error',
      data: null,
      issuedAt: input.issuedAt ?? input.fetched.issuedAt,
      validFrom: null,
      validTo: null,
      sourceUrl: input.fetched.sourceUrl,
      error: errMsg,
    };
  }
}

class SourceCacheSkip<T> extends Error {
  constructor(readonly result: SourceResult<T>) {
    super('mwx-cache-skip');
    this.name = 'SourceCacheSkip';
  }
}

/** Next.js Data Cache rejects `unstable_cache` payloads at or above 2MB. */
function isNextDataCacheLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /2\s*mb/i.test(msg) || /can not be cached/i.test(msg) || /cannot be cached/i.test(msg);
}

/** Cached parsed source; one entry per cache key (never stores raw gridpoint JSON). */
export function cachedSourceRead<T>(options: {
  cacheKey: string[];
  def: Pick<SourceDef, 'id' | 'url' | 'ttlSeconds' | 'expectedEveryHours'>;
  resolveUrl?: () => string;
  read: () => Promise<SourceResult<T>>;
  /** Fetch again in line when the saved copy is older than this, instead of showing it to the first visitor. */
  maxAgeSeconds?: number;
}): () => Promise<SourceResult<T>> {
  const cacheKey = ['mwx-ok-cache-v1', ...options.cacheKey];
  const compute = async (): Promise<SourceResult<T>> => {
    const result = await options.read();
    if (result.status === 'error' && result.error) {
      throw new SourceCacheSkip(result);
    }
    return { ...result, savedAtMs: Date.now() };
  };
  const cached = unstable_cache(compute, cacheKey, {
    revalidate: options.def.ttlSeconds,
    tags: [options.def.id],
  });
  return async (): Promise<SourceResult<T>> => {
    try {
      const ttlMs = options.def.ttlSeconds * 1000;
      const saved = await rememberTtl(cacheKey.join('\0'), ttlMs, cached);
      if (options.maxAgeSeconds === undefined || !savedTooLongAgo(saved.savedAtMs, options.maxAgeSeconds)) return saved;
      // A failed refresh keeps the saved copy; it carries its own time.
      return await rememberTtl(['fresh', ...cacheKey].join('\0'), ttlMs, compute).catch(() => saved);
    } catch (err) {
      if (err instanceof SourceCacheSkip) return err.result;
      if (isNextDataCacheLimitError(err)) {
        return compute();
      }
      throw err;
    }
  };
}
