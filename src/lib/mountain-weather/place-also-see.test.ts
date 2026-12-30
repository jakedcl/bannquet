import assert from 'node:assert/strict';
import test from 'node:test';
import { findMountainPlaceFromFiles } from '@/lib/mountain-weather/places-from-files';
import { catalogLinksForPlace } from '@/lib/mountain-weather/more-sources';
import { isRawDataHref } from '@/lib/mountain-weather/nws-product-page';
import { placeLinkBuckets } from '@/lib/mountain-weather/place-also-see';

test('place link buckets put MapClick on forecast and drop live source homepages', () => {
  const place = findMountainPlaceFromFiles('mount-marcy');
  assert.ok(place);
  const buckets = placeLinkBuckets(place.state, place.sectionId, place, null, []);
  const forecastHrefs = buckets.forecastAlsoSee.map((l) => l.href);
  assert.ok(forecastHrefs.some((h) => h.includes('MapClick.php')));
  const all = Object.values(buckets).flat();
  assert.ok(!all.some((l) => l.href.includes('cocorahs.org')));
  assert.ok(!all.some((l) => /NYS Mesonet/.test(l.label)));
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

test('no place link opens raw data, and storm totals stay on the snow card only', () => {
  for (const id of ['mount-marcy', 'whiteface-mountain', 'mount-washington', 'mount-mansfield', 'katahdin']) {
    const place = findMountainPlaceFromFiles(id);
    assert.ok(place, id);
    const buckets = placeLinkBuckets(place.state, place.sectionId, place, null, []);
    const all = Object.values(buckets).flat();
    assert.deepEqual(all.filter((l) => isRawDataHref(l.href)), [], id);
    assert.ok(!all.some((l) => /PNS|data API|How to read/.test(l.label)), id);
    assert.ok(buckets.forecastAlsoSee.some((l) => l.label.includes('AFD')), id);
  }
});
