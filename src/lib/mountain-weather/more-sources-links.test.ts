import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { allOutboundMoreSourceLinks } from '@/lib/mountain-weather/more-sources';
import { verifyMoreSourceLinks } from '@/lib/mountain-weather/more-sources-link-check';

const SKIP_LINK_CHECK = new Set<string>();
const SKIP_LINK_PREFIXES = [
  'https://forecast.weather.gov/product.php',
  'https://api.weather.gov/products/types/',
  'https://data.cocorahs.org/',
  'https://mesonet.agron.iastate.edu/',
];

function mockFetch(statusByUrl: Record<string, number>): typeof fetch {
  return async (input, init) => {
    const href = String(input);
    const status = statusByUrl[href] ?? 200;
    if (init?.method === 'HEAD') {
      return new Response(null, { status, headers: { 'content-type': 'text/plain' } });
    }
    return new Response('ok', { status, headers: { 'content-type': 'text/plain' } });
  };
}

describe('more-sources outbound links', () => {
  test('allOutboundMoreSourceLinks lists many unique https URLs', () => {
    const links = allOutboundMoreSourceLinks();
    assert.ok(links.length > 20);
    assert.ok(links.every((h) => h.startsWith('https://')));
    assert.equal(new Set(links).size, links.length);
  });

  test('verifyMoreSourceLinks records HTTP errors', async () => {
    const href = 'https://example.test/broken';
    const failures = await verifyMoreSourceLinks([href], {
      fetchFn: mockFetch({ [href]: 404 }),
      concurrency: 1,
    });
    assert.deepEqual(failures, ['404 https://example.test/broken']);
  });

  test('verifyMoreSourceLinks skips configured URLs and prefixes', async () => {
    const skipped = 'https://forecast.weather.gov/product.php?id=TEST';
    const failures = await verifyMoreSourceLinks([skipped, 'https://example.test/ok'], {
      fetchFn: mockFetch({ [skipped]: 500, 'https://example.test/ok': 200 }),
      skipUrls: SKIP_LINK_CHECK,
      skipPrefixes: SKIP_LINK_PREFIXES,
      concurrency: 2,
    });
    assert.deepEqual(failures, []);
  });

  test('outbound more-sources links pass mocked reachability check', async () => {
    const links = allOutboundMoreSourceLinks();
    const failures = await verifyMoreSourceLinks(links, {
      fetchFn: mockFetch({}),
      skipUrls: SKIP_LINK_CHECK,
      skipPrefixes: SKIP_LINK_PREFIXES,
    });
    assert.equal(failures.length, 0, failures.join('\n'));
  });
});