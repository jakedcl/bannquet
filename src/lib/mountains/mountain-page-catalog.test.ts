import assert from 'node:assert/strict';
import test from 'node:test';
import pairsFile from '../../../config/mountains/list-pairs.json';
import { challengePeakHref } from '@/lib/mountains';
import { placeHref } from '@/lib/mountain-weather/slugs';
import { resolveMountainPageCatalog } from '@/lib/mountains/mountain-page-catalog';
import { buildMountainsFromFiles } from '@/lib/catalog/import/mountains-from-files';
import { allMountainPlacesFromFiles } from '@/lib/mountain-weather/places-from-files';
import { allPeaksFromFiles } from '@/lib/catalog/import/challenges-from-files';

// File-backed catalog resolution for unit tests (no DATABASE_URL).
test('paired and list-only peaks resolve to the unified place layout slug', async () => {
  assert.ok(await resolveMountainPageCatalog('mount-marcy'));
  assert.ok(await resolveMountainPageCatalog('adk46_marcy'));
  const peaks = allPeaksFromFiles();
  const unpaired = peaks.find((peak) => challengePeakHref(peak.slug) === placeHref(peak.slug));
  assert.ok(unpaired);
  const page = await resolveMountainPageCatalog(unpaired!.slug);
  assert.ok(page);
  assert.equal(page!.curated, false);
  assert.equal(page!.id, unpaired!.slug);
});

test('challengePeakHref always targets /places', () => {
  for (const peak of allPeaksFromFiles()) {
    assert.ok(challengePeakHref(peak.slug).startsWith('/places/'));
  }
});

test('mountains index shape from files', () => {
  const mountains = buildMountainsFromFiles();
  assert.equal(
    mountains.length,
    allMountainPlacesFromFiles().length + allPeaksFromFiles().length - pairsFile.pairs.length,
  );
});

test('every challenge peak resolves to the unified mountain page catalog', async () => {
  const peaks = allPeaksFromFiles();
  assert.equal(peaks.length, 148);
  for (const peak of peaks) {
    const page = await resolveMountainPageCatalog(peak.slug);
    assert.ok(page, `missing catalog for ${peak.slug}`);
    assert.ok(
      await resolveMountainPageCatalog(challengePeakHref(peak.slug).replace(/^\/places\//, '')),
    );
  }
});