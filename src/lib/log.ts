/**
 * One-line JSON logs for Vercel runtime logs. No logging service, no secrets.
 * Upstream fetchers record failures with source, status and duration.
 */

export type LogLevel = 'info' | 'warn' | 'error';

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const REDACT_KEY =
  /^(authorization|cookie|set-cookie|password|passwd|secret|token|api[_-]?key|dsn|email)$/i;

export function stripQuery(url: string): string {
  const cut = url.split('?')[0] ?? url;
  return cut || url;
}

export function scrubText(value: string): string {
  return value.replace(EMAIL_RE, '[email]').replace(/(bearer\s+)[^\s,]+/gi, '$1[redacted]');
}

export function scrubValue(value: unknown, key?: string): unknown {
  if (key && REDACT_KEY.test(key)) return '[redacted]';
  if (typeof value === 'string') return scrubText(value);
  if (Array.isArray(value)) return value.map((item) => scrubValue(item));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = scrubValue(v, k);
    }
    return out;
  }
  return value;
}

/** Map an upstream URL to a short source id (nws, usgs, dec, coops, ...). */
export function inferUpstreamSource(url: string): string {
  let host = '';
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return 'unknown';
  }
  if (host === 'api.weather.gov' || host.endsWith('.weather.gov')) return 'nws';
  if (host === 'api.waterdata.usgs.gov' || host.endsWith('.usgs.gov')) return 'usgs';
  if (host.endsWith('.dec.ny.gov') || host === 'gisservices.dec.ny.gov') return 'dec';
  if (host.endsWith('tidesandcurrents.noaa.gov')) return 'coops';
  if (host === 'data.ny.gov' || host.endsWith('.data.ny.gov')) return 'ny-open-data';
  if (host.endsWith('resend.com')) return 'resend';
  if (host.endsWith('.arcgis.com') || host.includes('arcgis')) return 'arcgis';
  return host.replace(/^www\./, '') || 'unknown';
}

export type UpstreamFailure = {
  source: string;
  url?: string;
  status?: number | null;
  durationMs?: number;
  error?: string;
};

export function logJson(level: LogLevel, msg: string, fields?: Record<string, unknown>): void {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    msg,
    ...(fields ? (scrubValue(fields) as Record<string, unknown>) : {}),
  });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

export function logUpstreamFailure(failure: UpstreamFailure): void {
  const fields: Record<string, unknown> = {
    source: failure.source,
  };
  if (failure.url) fields.url = stripQuery(failure.url);
  if (failure.status !== undefined) fields.status = failure.status;
  if (failure.durationMs !== undefined) fields.durationMs = failure.durationMs;
  if (failure.error) fields.error = scrubText(failure.error).replace(/\s+/g, ' ').slice(0, 500);
  logJson('error', 'upstream_failure', fields);
}
