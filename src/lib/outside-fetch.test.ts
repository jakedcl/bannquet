import assert from 'node:assert/strict';
import test from 'node:test';
import { outsideFetch } from './outside-fetch';

function withLoggedErrors(run: () => Promise<void>): Promise<Record<string, unknown>[]> {
  const lines: Record<string, unknown>[] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => {
    const raw = String(args[0]);
    try {
      lines.push(JSON.parse(raw) as Record<string, unknown>);
    } catch {
      lines.push({ raw });
    }
  };
  return run().finally(() => {
    console.error = original;
  }).then(() => lines);
}

test('outsideFetch logs source, status and duration on HTTP errors and still returns the response', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => new Response('nope', { status: 503 })) as typeof fetch;
  try {
    const lines = await withLoggedErrors(async () => {
      const res = await outsideFetch('https://api.weather.gov/stations');
      assert.equal(res.status, 503);
    });
    assert.equal(lines.length, 1);
    assert.equal(lines[0]!.msg, 'upstream_failure');
    assert.equal(lines[0]!.source, 'nws');
    assert.equal(lines[0]!.status, 503);
    assert.equal(lines[0]!.url, 'https://api.weather.gov/stations');
    assert.equal(typeof lines[0]!.durationMs, 'number');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('outsideFetch logs a thrown error, then rethrows', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    throw new Error('network down');
  }) as typeof fetch;
  try {
    let caught: unknown;
    const lines = await withLoggedErrors(async () => {
      try {
        await outsideFetch('https://api.waterdata.usgs.gov/ogcapi/v0/');
      } catch (err) {
        caught = err;
      }
    });
    assert.equal((caught as Error).message, 'network down');
    assert.equal(lines.length, 1);
    assert.equal(lines[0]!.source, 'usgs');
    assert.equal(lines[0]!.status, null);
    assert.equal(lines[0]!.error, 'network down');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('outsideFetch does not log a successful response', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => new Response('{}', { status: 200 })) as typeof fetch;
  try {
    const lines = await withLoggedErrors(async () => {
      const res = await outsideFetch('https://api.weather.gov/');
      assert.equal(res.ok, true);
    });
    assert.equal(lines.length, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
