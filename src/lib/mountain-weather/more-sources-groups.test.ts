import assert from 'node:assert/strict';
import test from 'node:test';
import { findMountainPlaceFromFiles } from '@/lib/mountain-weather/places-from-files';
import { moreSourcesForPlace, moreSourcesForState } from '@/lib/mountain-weather/more-sources';

test('every source link appears once on a place page', () => {
  const place = findMountainPlaceFromFiles('mount-washington');
  assert.ok(place);
  const groups = moreSourcesForPlace(place.state, place.sectionId, place);
  const hrefs = Object.values(groups).flat().map((l) => l.href);
  assert.equal(new Set(hrefs).size, hrefs.length);
});

test('every source link appears once on a state page', () => {
  const hrefs = Object.values(moreSourcesForState('ny')).flat().map((l) => l.href);
  assert.equal(new Set(hrefs).size, hrefs.length);
});