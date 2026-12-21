import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseStationResponse } from '@/lib/mountain-weather/station-fields';
import { buildStationHeadline } from '@/lib/mountain-weather/station-page-headline';

test('headline promotes temperature, wind, gust, direction, and humidity', () => {
  const text = readFileSync(new URL('./fixtures/stations/mwo-cann.json', import.meta.url), 'utf8');
  const parsed = parseStationResponse('MWO', text);
  const headline = buildStationHeadline(parsed.fields);
  assert.ok(headline.parts.some((part) => part.includes('°F') || part.includes('°')));
  assert.ok(headline.parts.some((part) => part.includes('mph')));
  assert.ok(headline.parts.some((part) => part.includes('RH')));
  const windPart = headline.parts.find((part) => part.includes('mph'));
  assert.ok(windPart?.includes('gust'));
});