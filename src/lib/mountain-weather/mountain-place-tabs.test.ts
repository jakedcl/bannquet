import assert from 'node:assert/strict';
import test from 'node:test';
import { mountainPlaceLegacyHash, mountainPlaceTabOf, mountainPlaceTabsFor } from '@/lib/mountain-weather/mountain-place-tabs';

test('mount washington tabs omit legacy More tab', () => {
  const ids = mountainPlaceTabsFor('mount-washington').map((tab) => tab.id);
  assert.deepEqual(ids, ['forecast', 'now', 'snow', 'radar']);
});

test('legacy place tab aliases', () => {
  assert.equal(mountainPlaceTabOf('live', 'mount-washington'), 'now');
  assert.equal(mountainPlaceTabOf('snow', 'mount-washington'), 'snow');
  assert.equal(mountainPlaceTabOf('maps', 'mount-washington'), 'radar');
  assert.equal(mountainPlaceTabOf('more', 'mount-washington'), 'forecast');
});

test('unified main legacy hashes', () => {
  assert.equal(mountainPlaceLegacyHash('now'), '#live');
  assert.equal(mountainPlaceLegacyHash('snow'), '#snow');
  assert.equal(mountainPlaceLegacyHash('radar'), '#radar');
  assert.equal(mountainPlaceLegacyHash('forecast'), null);
});