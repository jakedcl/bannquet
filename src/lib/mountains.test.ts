import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { allPeaks } from './challenges';
import { allMountainPlaces } from './mountain-weather/places';
import { allMountains, mountainForPeak, mountainForPlace } from './mountains';
import { buildMountains, labelNamesSummit, matchPlacesToPeaks, type MatchPeak, type MatchPlace } from './mountains-match';

describe('config/mountains.json', () => {
  const mountains = allMountains();

  it('has unique ids', () => {
    assert.equal(new Set(mountains.map((m) => m.id)).size, mountains.length);
  });

  it('holds every list peak exactly once', () => {
    const slugs = mountains.flatMap((m) => m.peaks);
    assert.equal(new Set(slugs).size, slugs.length);
    assert.deepEqual(new Set(slugs), new Set(allPeaks().map((p) => p.slug)));
  });

  it('holds every summit place once and no bases', () => {
    const places = allMountainPlaces();
    const used = mountains.flatMap((m) => (m.place ? [m.place] : []));
    assert.equal(new Set(used).size, used.length);
    for (const place of places) assert.equal(used.includes(place.id), !place.isBase, place.id);
  });

  it('looks up by place and by peak', () => {
    assert.equal(mountainForPlace('mount-marcy')?.peaks[0], 'adk46_marcy');
    assert.equal(mountainForPeak('adk46_marcy')?.place, 'mount-marcy');
    assert.equal(mountainForPlace('keene-valley'), null);
  });
});

describe('mountain matching', () => {
  const place = (over: Partial<MatchPlace>): MatchPlace => ({ id: 'p', name: 'Slide Mountain', state: 'ny', lat: 42, lng: -74, elevationFt: 4180, isBase: false, ...over });
  const peak = (over: Partial<MatchPeak>): MatchPeak => ({ slug: 'cat3500_slide', name: 'Slide Mountain', listId: 'cat3500', lat: 42, lng: -74, elevationFt: 4180, ...over });

  it('pairs a place and a peak on the same summit, and never a base', () => {
    assert.equal(matchPlacesToPeaks([place({})], [peak({ lat: 42.005 })]).length, 1);
    assert.equal(matchPlacesToPeaks([place({ isBase: true })], [peak({})]).length, 0);
  });

  it('allows a farther pair only when the names agree', () => {
    assert.equal(matchPlacesToPeaks([place({})], [peak({ lat: 42.015 })]).length, 1);
    assert.equal(matchPlacesToPeaks([place({ name: 'Red Hill' })], [peak({ lat: 42.015 })]).length, 0);
  });

  it('keeps the place id and takes the list values', () => {
    const [m] = buildMountains([place({ id: 'slide-mountain', elevationFt: 4200 })], [peak({})], []);
    assert.deepEqual([m.id, m.place, m.elevationFt, m.state], ['slide-mountain', 'slide-mountain', 4180, 'NY']);
  });

  it('reads a Peak Finder label as the summit only when all its words are in the name', () => {
    assert.ok(labelNamesSummit('Hamlin Peak', 'Katahdin, Hamlin Peak'));
    assert.ok(!labelNamesSummit('South Brother', 'North Brother'));
    assert.ok(!labelNamesSummit('North Bearpen Mountain', 'Bearpen Mountain'));
  });
});
