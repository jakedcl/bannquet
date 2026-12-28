import assert from 'node:assert/strict';
import test from 'node:test';
import { allPeaksFromFiles } from '@/lib/catalog/import/challenges-from-files';
import { allMountainPlacesFromFiles } from './places-from-files';
import { mountainWeatherPath, placeHref, RETIRED_PLACE_IDS } from './slugs';

test('placeHref uses canonical place id', () => {
  assert.equal(placeHref('mt-marcy'), '/places/mount-marcy');
  assert.equal(placeHref('mount-marcy'), '/places/mount-marcy');
});

test('mountainWeatherPath points at mountains index and place detail', () => {
  assert.equal(mountainWeatherPath('ny'), '/peaks?state=ny');
  assert.equal(mountainWeatherPath('ny', 'adirondack-high-peaks'), '/peaks?state=ny');
  assert.equal(mountainWeatherPath('ny', 'adirondack-high-peaks', 'mount-marcy'), '/places/mount-marcy');
});

test('every retired place is off the list and its old link goes straight to a live page', () => {
  const live = new Set(allMountainPlacesFromFiles().map((place) => place.id));
  const peaks = new Set(allPeaksFromFiles().map((peak) => peak.slug));
  for (const [id, next] of Object.entries(RETIRED_PLACE_IDS)) {
    assert.equal(live.has(id), false, `${id} is still listed`);
    assert.ok(live.has(next) || peaks.has(next), `${id} points at ${next}, which has no page`);
    assert.equal(placeHref(id), `/places/${next}`);
  }
});
