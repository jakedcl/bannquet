import assert from 'node:assert/strict';
import test from 'node:test';
import pairsFile from '../../config/mountains/list-pairs.json';
import { allPeaksFromFiles, loadChallengesFromFiles } from '@/lib/catalog/import/challenges-from-files';
import { allMountainPlacesFromFiles } from '@/lib/mountain-weather/places-from-files';
import { buildMountainsFromFiles } from '@/lib/catalog/import/mountains-from-files';
import { challengePeakHref, mountainsFrom } from './mountains';
import { placeHref } from '@/lib/mountain-weather/slugs';

const mountains = buildMountainsFromFiles();

test('every pair points at a real list peak and a real weather place', () => {
  const peaks = new Set(allPeaksFromFiles().map((p) => p.slug));
  const places = new Set(allMountainPlacesFromFiles().map((p) => p.id));
  for (const pair of pairsFile.pairs) {
    assert.ok(peaks.has(pair.peak), pair.peak);
    assert.ok(places.has(pair.place), pair.place);
  }
});

test('a list peak or weather place is never counted twice', () => {
  const peakSlugs = mountains.flatMap((m) => m.peaks.map((p) => p.slug));
  assert.equal(new Set(peakSlugs).size, peakSlugs.length);
  assert.equal(peakSlugs.length, allPeaksFromFiles().length);
  assert.equal(new Set(mountains.map((m) => m.id)).size, mountains.length);
});

test('totals: weather places plus list peaks minus the paired ones', () => {
  assert.equal(mountains.length, allMountainPlacesFromFiles().length + allPeaksFromFiles().length - pairsFile.pairs.length);
  assert.equal(mountains.filter((m) => !m.isBase).length, 190);
});

test('a paired mountain uses the official list elevation', () => {
  const dix = mountains.find((m) => m.id === 'dix-mountain');
  assert.equal(dix?.elevationFt, 4823);
  assert.equal(dix?.peaks[0].listShort, 'ADK 46');
});

test('paired list peaks link to the weather place page', () => {
  assert.equal(challengePeakHref('adk46_marcy'), placeHref('mount-marcy'));
  const gray = mountains.find((m) => m.name === 'Gray Peak');
  assert.ok(gray?.peaks[0]);
  assert.equal(challengePeakHref(gray.peaks[0].slug), placeHref(gray.peaks[0].slug));
});

test('neighbors that are separate mountains stay separate', () => {
  const gray = mountains.find((m) => m.name === 'Gray Peak');
  assert.ok(gray && gray.place === null);
  const marcy = mountains.find((m) => m.id === 'mount-marcy');
  assert.equal(marcy?.peaks.length, 1);
});
test('buildMountainsFromFiles matches mountainsFrom for the shipped catalog', () => {
  const places = allMountainPlacesFromFiles();
  const challenges = loadChallengesFromFiles();
  const pairs = new Map(pairsFile.pairs.map((p) => [p.peak, p.place]));
  const fromFiles = buildMountainsFromFiles(challenges).map((m) => m.id).sort();
  const fromCatalog = mountainsFrom(places, challenges, pairs).map((m) => m.id).sort();
  assert.deepEqual(fromFiles, fromCatalog);
});

test('a pair from a newer deploy, to a place this build does not have, leaves the peak on its own', () => {
  const pairs = new Map(pairsFile.pairs.map((p) => [p.peak, p.place]));
  pairs.set('cat3500_black_dome', 'not-a-place-yet');
  const built = mountainsFrom(allMountainPlacesFromFiles(), loadChallengesFromFiles(), pairs);
  // The Black Dome place and its peak are now two rows instead of one.
  assert.equal(built.length, mountains.length + 1);
  assert.equal(built.find((m) => m.id === 'cat3500_black_dome')?.place, null);
});
