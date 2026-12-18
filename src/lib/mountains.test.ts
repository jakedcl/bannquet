import assert from 'node:assert/strict';
import test from 'node:test';
import pairsFile from '../../config/mountains/list-pairs.json';
import { allPeaks } from '@/lib/challenges';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { buildMountains, challengePeakHref } from './mountains';
import { placeHref } from '@/lib/mountain-weather/slugs';

const mountains = buildMountains();

test('every pair points at a real list peak and a real weather place', () => {
  const peaks = new Set(allPeaks().map((p) => p.slug));
  const places = new Set(allMountainPlaces().map((p) => p.id));
  for (const pair of pairsFile.pairs) {
    assert.ok(peaks.has(pair.peak), pair.peak);
    assert.ok(places.has(pair.place), pair.place);
  }
});

test('a list peak or weather place is never counted twice', () => {
  const peakSlugs = mountains.flatMap((m) => m.peaks.map((p) => p.slug));
  assert.equal(new Set(peakSlugs).size, peakSlugs.length);
  assert.equal(peakSlugs.length, allPeaks().length);
  assert.equal(new Set(mountains.map((m) => m.id)).size, mountains.length);
});

test('totals: weather places plus list peaks minus the paired ones', () => {
  assert.equal(mountains.length, allMountainPlaces().length + allPeaks().length - pairsFile.pairs.length);
  assert.equal(mountains.filter((m) => !m.isBase).length, 192);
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
  assert.equal(challengePeakHref(gray.peaks[0].slug), `/peaks/${gray.peaks[0].slug}`);
});

test('neighbors that are separate mountains stay separate', () => {
  const gray = mountains.find((m) => m.name === 'Gray Peak');
  assert.ok(gray && gray.place === null);
  const marcy = mountains.find((m) => m.id === 'mount-marcy');
  assert.equal(marcy?.peaks.length, 1);
});
