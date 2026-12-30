import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseStationResponse } from '@/lib/mountain-weather/station-fields';
import { buildStationHeadline } from '@/lib/mountain-weather/station-page-headline';

test('headline promotes temperature, wind, gust, direction, and humidity', () => {
  const text = readFileSync(new URL('./fixtures/stations/mwo-cann.json', import.meta.url), 'utf8');
  const parsed = parseStationResponse('MWO', text);
  const headline = buildStationHeadline(parsed.fields);
  const stat = (label: string) => headline.stats.find((item) => item.label === label);
  assert.ok(stat('Air temperature')?.value.includes('°'));
  assert.ok(stat('Wind')?.value.includes('mph'));
  assert.match(stat('Wind')?.detail ?? '', /gust .*from/i);
  assert.ok(stat('Humidity')?.value.includes('%'));
});