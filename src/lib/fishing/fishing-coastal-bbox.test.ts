import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fishingCoopsActiveForBbox, fishingUsgsExtraActiveForBbox } from './fishing-coastal-bbox';

test('coastal NOAA tides active on Sandy Hook, not in central Pennsylvania', () => {
  assert.equal(fishingCoopsActiveForBbox('-74.20,39.90,-73.90,40.20'), true);
  assert.equal(fishingCoopsActiveForBbox('-79.5,42.2,-79.0,42.5'), false);
});

test('extra USGS flow active in the Northeast viewport', () => {
  assert.equal(fishingUsgsExtraActiveForBbox('-75.05,41.85,-74.00,42.25'), true);
  assert.equal(fishingUsgsExtraActiveForBbox('-95,40,-94,41'), false);
});