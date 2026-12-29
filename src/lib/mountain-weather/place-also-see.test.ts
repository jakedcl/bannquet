import assert from 'node:assert/strict';
import test from 'node:test';
import { findMountainPlaceFromFiles } from '@/lib/mountain-weather/places-from-files';
import { catalogLinksForPlace } from '@/lib/mountain-weather/more-sources';
import { placeLinkBuckets } from '@/lib/mountain-weather/place-also-see';

test('place link buckets put MapClick on forecast and CoCoRaHS on live', () => {
  const place = findMountainPlaceFromFiles('mount-marcy');
  assert.ok(place);
  const buckets = placeLinkBuckets(place.state, place.sectionId, place, null, []);
  const forecastHrefs = buckets.forecastAlsoSee.map((l) => l.href);
  const liveHrefs = buckets.liveAlsoSee.map((l) => l.href);
  assert.ok(forecastHrefs.some((h) => h.includes('MapClick.php')));
  assert.ok(liveHrefs.some((h) => h.includes('cocorahs.org')));
  assert.ok(!buckets.moreLinks.some((l) => l.label.includes('Zone Forecast')));
  assert.ok(!buckets.moreLinks.some((l) => l.label.includes('Climate Data Online')));
});

test('cut catalog entries are omitted from place pages', () => {
  const place = findMountainPlaceFromFiles('mount-marcy');
  assert.ok(place);
  const ids = catalogLinksForPlace(place.state, place.sectionId, place).map((e) => e.id);
  assert.ok(!ids.some((id) => /^zfp-/.test(id) || /^sft-/.test(id) || /^hyd-/.test(id)));
  assert.equal(ids.includes('iem-coop'), false);
  assert.equal(ids.includes('ncei'), false);
});