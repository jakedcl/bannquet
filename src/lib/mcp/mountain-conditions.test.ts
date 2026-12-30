import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMountainConditions,
  MOUNTAIN_ALERT_LIMIT,
  MOUNTAIN_FORECAST_PERIODS,
  MOUNTAIN_NARRATIVE_PERIODS,
  MOUNTAIN_SNOW_ROWS,
} from '@/lib/mcp/tools/mountain-conditions';
import { envelope, mapSourceStatus, okResult, STRUCTURED_CONTENT_MAX_BYTES, structuredBytes } from '@/lib/mcp/result';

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

test('mountain conditions keep the full NWS week, not just the next day or two', () => {
  assert.equal(MOUNTAIN_FORECAST_PERIODS, 14);
  assert.equal(MOUNTAIN_NARRATIVE_PERIODS, 14);
  assert.ok(MOUNTAIN_ALERT_LIMIT >= 12);
  assert.ok(MOUNTAIN_SNOW_ROWS >= 8);
  const periods = Array.from({ length: 14 }, (_, index) => ({
    name: index === 0 ? 'Today' : `Day ${index}`,
    temperatureF: 20 + index,
    wind: 'W 10 mph',
    shortForecast: 'Partly sunny',
  }));
  const structured = envelope({
    path: '/places/gore-mountain',
    sources: [{ name: 'National Weather Service', updatedAt: '2026-12-30T06:36:02Z', updatedAgo: '5h ago', status: 'ok' }],
    data: { forecast: { periods } },
  });
  const result = okResult('Gore Mountain conditions.', structured);
  const kept = (result.structuredContent.data as { forecast: { periods: { name: string }[] } }).forecast.periods;
  assert.equal(kept.length, 14);
  assert.equal(kept.at(-1)?.name, 'Day 13');
  assert.ok(structuredBytes(result.structuredContent) < STRUCTURED_CONTENT_MAX_BYTES);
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
