import assert from 'node:assert/strict';
import test from 'node:test';
import {
  mountainPlaceIsMoreView,
  mountainPlaceLegacyHash,
  mountainPlaceTabOf,
  mountainPlaceTabsFor,
} from '@/lib/mountain-weather/mountain-place-tabs';

test('mount washington tabs include Snow', () => {
  const ids = mountainPlaceTabsFor('mount-washington').map((tab) => tab.id);
  assert.deepEqual(ids, ['forecast', 'now', 'snow', 'radar', 'more']);
});

test('legacy place tab aliases', () => {
  assert.equal(mountainPlaceTabOf('live', 'mount-washington'), 'now');
  assert.equal(mountainPlaceTabOf('snow', 'mount-washington'), 'snow');
  assert.equal(mountainPlaceTabOf('maps', 'mount-washington'), 'radar');
});

test('unified main legacy hashes and more view', () => {
  assert.equal(mountainPlaceLegacyHash('now'), '#live');
  assert.equal(mountainPlaceLegacyHash('snow'), '#snow');
  assert.equal(mountainPlaceLegacyHash('radar'), '#radar');
  assert.equal(mountainPlaceLegacyHash('forecast'), null);
  assert.equal(mountainPlaceIsMoreView('more'), true);
  assert.equal(mountainPlaceIsMoreView('forecast'), false);
});