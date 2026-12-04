import { logUpstreamFailure } from '@/lib/log';

/** Server-side diagnostics for Vercel/runtime logs (no secrets). */
export function logMountainWeatherSourceError(
  sourceId: string,
  sourceUrl: string,
  message: string,
): void {
  logUpstreamFailure({
    source: sourceId,
    url: sourceUrl,
    error: message,
  });
}
