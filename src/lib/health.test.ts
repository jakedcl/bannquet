import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getHealthReport,
  HEALTH_CACHE_MS,
  HEALTH_FEEDS,
  resetHealthCache,
} from './health';

test('HEALTH_FEEDS covers the key upstreams once each', () => {
  assert.deepEqual(
    HEALTH_FEEDS.map((feed) => feed.id),
    ['nws', 'usgs', 'dec', 'coops'],
  );
});

function jsonResponse(status = 200): Response {
  return new Response('{}', { status, headers: { 'content-type': 'application/json' } });
}

test('getHealthReport is ok when the database and every feed answers', async () => {
  resetHealthCache();
  const urls: string[] = [];
  const report = await getHealthReport({
    checkDatabase: async () => undefined,
    fetchImpl: async (input) => {
      urls.push(String(input));
      return jsonResponse();
    },
  });
  assert.equal(report.ok, true);
  assert.equal(report.cached, false);
  assert.equal(report.checks.database.ok, true);
  for (const id of ['nws', 'usgs', 'dec', 'coops'] as const) {
    assert.equal(report.checks[id].ok, true);
    assert.equal(report.checks[id].status, 200);
  }
  assert.equal(urls.length, 4);
});

test('getHealthReport is not ok when a feed returns 503, and caches for a minute', async () => {
  resetHealthCache();
  let fetches = 0;
  const fetchImpl: typeof fetch = async (input) => {
    fetches += 1;
    const url = String(input);
    if (url.includes('weather.gov')) return jsonResponse(503);
    return jsonResponse();
  };
  const first = await getHealthReport({
    checkDatabase: async () => undefined,
    fetchImpl,
    now: 1_000,
  });
  assert.equal(first.ok, false);
  assert.equal(first.cached, false);
  assert.equal(first.checks.nws.ok, false);
  assert.equal(first.checks.nws.status, 503);
  assert.equal(first.checks.usgs.ok, true);
  assert.equal(fetches, 5);

  const cached = await getHealthReport({
    checkDatabase: async () => {
      throw new Error('should not run while cached');
    },
    fetchImpl: async () => {
      throw new Error('should not fetch while cached');
    },
    now: 1_000 + HEALTH_CACHE_MS - 1,
  });
  assert.equal(cached.cached, true);
  assert.equal(cached.ok, false);
  assert.equal(cached.checks.nws.status, 503);
  assert.equal(fetches, 5);

  const refreshed = await getHealthReport({
    checkDatabase: async () => undefined,
    fetchImpl: async () => jsonResponse(),
    now: 1_000 + HEALTH_CACHE_MS + 1,
  });
  assert.equal(refreshed.cached, false);
  assert.equal(refreshed.ok, true);
  assert.equal(refreshed.checks.nws.ok, true);
});

test('a down database is reported even when feeds are up', async () => {
  resetHealthCache();
  const report = await getHealthReport({
    checkDatabase: async () => {
      throw new Error('DATABASE_URL is not set');
    },
    fetchImpl: async () => jsonResponse(),
  });
  assert.equal(report.ok, false);
  assert.equal(report.checks.database.ok, false);
  assert.equal(report.checks.database.error, 'DATABASE_URL is not set');
  assert.equal(report.checks.nws.ok, true);
});

test('NWS is retried once before marking unhealthy', async () => {
  resetHealthCache();
  let nwsAttempts = 0;
  const report = await getHealthReport({
    checkDatabase: async () => undefined,
    timeoutMs: 4_000,
    fetchImpl: async (input) => {
      if (String(input).includes('weather.gov')) {
        nwsAttempts += 1;
        if (nwsAttempts === 1) return jsonResponse(503);
      }
      return jsonResponse();
    },
  });
  assert.equal(nwsAttempts, 2);
  assert.equal(report.checks.nws.ok, true);
});

test('a feed timeout is a failed check, not a thrown error', async () => {
  resetHealthCache();
  const report = await getHealthReport({
    checkDatabase: async () => undefined,
    timeoutMs: 20,
    fetchImpl: async (input, init) => {
      if (String(input).includes('usgs.gov')) {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(resolve, 50);
          init?.signal?.addEventListener('abort', () => {
            clearTimeout(timer);
            reject(init.signal?.reason ?? new DOMException('This operation was aborted', 'AbortError'));
          });
        });
      }
      return jsonResponse();
    },
  });
  assert.equal(report.ok, false);
  assert.equal(report.checks.usgs.ok, false);
  assert.match(String(report.checks.usgs.error), /timeout|aborted|abort/i);
});
