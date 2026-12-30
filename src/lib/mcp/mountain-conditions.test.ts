import assert from 'node:assert/strict';
import test from 'node:test';
import { getMountainConditions } from '@/lib/mcp/tools/mountain-conditions';
import { envelope, mapSourceStatus, STRUCTURED_CONTENT_MAX_BYTES, structuredBytes } from '@/lib/mcp/result';

test('retired place ids return an error that names the redirect', async () => {
  const result = await getMountainConditions({ place: 'franconia-notch' });
  assert.equal(result.isError, true);
  assert.match(result.content[0]?.text ?? '', /retired/i);
  assert.match(result.content[0]?.text ?? '', /cannon-mountain/);
});

test('unknown mountain slug is an error that suggests search_places', async () => {
  if (!process.env.DATABASE_URL && !process.env.DATABASE_URL_UNPOOLED) return;
  const result = await getMountainConditions({ place: 'not-a-real-peak-xyz' });
  if (result.content[0]?.text === 'Bannquet data is temporarily unavailable.') return;
  assert.equal(result.isError, true);
  assert.match(result.content[0]?.text ?? '', /search_places/);
});

test('a failed source maps to unavailable while the envelope still returns', () => {
  assert.equal(mapSourceStatus('error'), 'unavailable');
  assert.equal(mapSourceStatus('ok'), 'ok');
  assert.equal(mapSourceStatus('seasonal-off'), 'seasonal-off');
  const structured = envelope({
    path: '/places/mount-marcy',
    sources: [
      { name: 'National Weather Service', updatedAt: null, updatedAgo: null, status: 'unavailable' },
      { name: 'Nearby stations', updatedAt: '2026-12-29T18:00:00Z', updatedAgo: '20m ago', status: 'ok' },
    ],
    data: { mountainForecast: null, avalanche: null, discussion: { afd: { text: 'Key messages' } } },
  });
  assert.equal(structured.data.mountainForecast, null);
  assert.equal(structured.data.avalanche, null);
  assert.ok(structuredBytes(structured) < STRUCTURED_CONTENT_MAX_BYTES);
});
