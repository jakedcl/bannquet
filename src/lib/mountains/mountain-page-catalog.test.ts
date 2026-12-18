import assert from 'node:assert/strict';
import test from 'node:test';
import { allPeaks } from '@/lib/challenges';
import { challengePeakHref } from '@/lib/mountains';
import { placeHref } from '@/lib/mountain-weather/slugs';
import { resolveMountainPageCatalog } from '@/lib/mountains/mountain-page-catalog';

test('paired and list-only peaks resolve to the unified place layout slug', () => {
  assert.ok(resolveMountainPageCatalog('mount-marcy'));
  assert.ok(resolveMountainPageCatalog('adk46_marcy'));
  const unpaired = allPeaks().find((peak) => challengePeakHref(peak.slug) === placeHref(peak.slug));
  assert.ok(unpaired);
  const page = resolveMountainPageCatalog(unpaired!.slug);
  assert.ok(page);
  assert.equal(page!.curated, false);
  assert.equal(page!.id, unpaired!.slug);
});

test('challengePeakHref always targets /places', () => {
  for (const peak of allPeaks()) {
    assert.ok(challengePeakHref(peak.slug).startsWith('/places/'));
  }
});

test('every challenge peak resolves to the unified mountain page catalog', () => {
  const peaks = allPeaks();
  assert.equal(peaks.length, 148);
  for (const peak of peaks) {
    const page = resolveMountainPageCatalog(peak.slug);
    assert.ok(page, `missing catalog for ${peak.slug}`);
    assert.ok(resolveMountainPageCatalog(challengePeakHref(peak.slug).replace(/^\/places\//, '')));
  }
});