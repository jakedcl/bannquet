import assert from 'node:assert/strict';
import test from 'node:test';
import {
  inferUpstreamSource,
  logUpstreamFailure,
  scrubText,
  scrubValue,
  stripQuery,
} from './log';

test('stripQuery drops the query string but keeps the path', () => {
  assert.equal(stripQuery('https://api.weather.gov/stations?foo=1'), 'https://api.weather.gov/stations');
});

test('scrubText redacts emails and bearer tokens', () => {
  assert.equal(scrubText('mail me at jake@dcldev.com please'), 'mail me at [email] please');
  assert.equal(scrubText('Authorization: Bearer abc.def'), 'Authorization: Bearer [redacted]');
});

test('scrubValue redacts secret keys and emails in nested objects', () => {
  const cleaned = scrubValue({
    message: 'reset jake@dcldev.com',
    authorization: 'Bearer secret',
    cookie: 'session=abc',
    nested: { apiKey: 'xyz', ok: 1 },
  }) as Record<string, unknown>;
  assert.equal(cleaned.message, 'reset [email]');
  assert.equal(cleaned.authorization, '[redacted]');
  assert.equal(cleaned.cookie, '[redacted]');
  assert.deepEqual(cleaned.nested, { apiKey: '[redacted]', ok: 1 });
});

test('inferUpstreamSource maps known hosts', () => {
  assert.equal(inferUpstreamSource('https://api.weather.gov/'), 'nws');
  assert.equal(inferUpstreamSource('https://api.waterdata.usgs.gov/ogcapi/v0/'), 'usgs');
  assert.equal(inferUpstreamSource('https://gisservices.dec.ny.gov/arcgis/rest/services/dil'), 'dec');
  assert.equal(
    inferUpstreamSource('https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?station=1'),
    'coops',
  );
  assert.equal(inferUpstreamSource('not a url'), 'unknown');
});

test('logUpstreamFailure writes one JSON error line with source, status and duration', () => {
  const lines: string[] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => {
    lines.push(String(args[0]));
  };
  try {
    logUpstreamFailure({
      source: 'nws',
      url: 'https://api.weather.gov/points/44,-74?email=jake@dcldev.com',
      status: 503,
      durationMs: 42,
      error: 'HTTP 503',
    });
  } finally {
    console.error = original;
  }
  assert.equal(lines.length, 1);
  const parsed = JSON.parse(lines[0]!) as Record<string, unknown>;
  assert.equal(parsed.level, 'error');
  assert.equal(parsed.msg, 'upstream_failure');
  assert.equal(parsed.source, 'nws');
  assert.equal(parsed.url, 'https://api.weather.gov/points/44,-74');
  assert.equal(parsed.status, 503);
  assert.equal(parsed.durationMs, 42);
  assert.equal(parsed.error, 'HTTP 503');
  assert.equal(typeof parsed.ts, 'string');
});
