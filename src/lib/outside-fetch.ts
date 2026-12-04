import { inferUpstreamSource, logUpstreamFailure } from '@/lib/log';

/**
 * fetch for outside data (NWS, NOAA, USGS, NY open data, Resend). Each call
 * gives up after `ms` so one slow source can't hold a page until the
 * function times out (fishing pages were returning 504s). Callers already
 * treat a thrown error as "data unavailable". Failures are logged as one
 * JSON line with source, status and duration.
 */
export async function outsideFetch(
  url: string | URL,
  init: RequestInit & { next?: { revalidate?: number | false; tags?: string[] } } = {},
  ms = 5_000,
): Promise<Response> {
  const started = Date.now();
  const href = String(url);
  try {
    const timeout = AbortSignal.timeout(ms);
    const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
    const response = await fetch(url, { ...init, signal });
    if (!response.ok) {
      logUpstreamFailure({
        source: inferUpstreamSource(href),
        url: href,
        status: response.status,
        durationMs: Date.now() - started,
        error: `HTTP ${response.status}`,
      });
    }
    return response;
  } catch (err) {
    logUpstreamFailure({
      source: inferUpstreamSource(href),
      url: href,
      status: null,
      durationMs: Date.now() - started,
      error: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}
