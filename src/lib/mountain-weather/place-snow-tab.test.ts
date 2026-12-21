import assert from 'node:assert/strict';
import test from 'node:test';
import { placeShowsSnowTab } from '@/lib/mountain-weather/place-snow-tab';

test('Mount Washington shows the Snow tab', () => {
  assert.equal(placeShowsSnowTab('mount-washington'), true);
});