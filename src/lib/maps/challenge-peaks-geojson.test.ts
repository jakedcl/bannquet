import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, test } from 'node:test';
import { allPeaksFromFiles } from '@/lib/catalog/import/challenges-from-files';
import { pairedPlaceIdFromFiles } from '@/lib/catalog/import/mountains-from-files';
import { allMountainPlacesFromFiles } from '@/lib/mountain-weather/places-from-files';
import { mountainWeatherPath, placeHref } from '@/lib/mountain-weather/slugs';
import { loadChallengeListShortsByPlaceId, loadChallengePeakCatalogRows } from '@/lib/maps/challenge-peaks-catalog.server';
import { challengePeakMapCount, challengePeaksGeoJson } from '@/lib/maps/challenge-peaks-geojson';
import { unifiedCollapsedRowSpec } from '@/lib/maps/unified-map-legend-rows';

describe('challenge peaks map geojson', () => {
  test('catalog loader does not read git challenge files or loadCatalogItems', () => {
    const catalog = readFileSync(resolve(import.meta.dirname, 'challenge-peaks-catalog.server.ts'), 'utf8');
    const geojson = readFileSync(resolve(import.meta.dirname, 'challenge-peaks-geojson.ts'), 'utf8');
    assert.match(catalog, /catalogMountainPeaks/);
    assert.match(catalog, /catalogPeakPairs/);
    assert.match(catalog, /kind, 'peak'|kind = 'peak'|eq\(catalogEntries.kind, 'peak'\)/);
    assert.equal(catalog.includes('loadCatalogItems'), false);
    assert.equal(geojson.includes('FromFiles'), false);
    assert.equal(geojson.includes('loadCatalogItems'), false);
  });

  test('loader exposes all list peaks', async () => {
    const peaks = allPeaksFromFiles();
    const catalogPeaks = await loadChallengePeakCatalogRows();
    assert.equal(await challengePeakMapCount(), peaks.length);
    assert.equal(await challengePeakMapCount(), 148);
    assert.equal(catalogPeaks.length, 148);
    const collection = await challengePeaksGeoJson();
    assert.equal(collection.features.length, peaks.length);
    const slugs = new Set(collection.features.map((f) => f.properties?.slug));
    for (const peak of peaks) assert.ok(slugs.has(peak.slug));
    for (const peak of peaks) {
      const feature = collection.features.find((row) => row.properties?.slug === peak.slug);
      assert.equal(feature?.properties?.name, peak.name);
      assert.deepEqual(feature?.geometry, { type: 'Point', coordinates: [peak.lng, peak.lat] });
    }
  });

  test('paired peaks carry the mountain place href', async () => {
    const peaks = allPeaksFromFiles();
    let paired: (typeof peaks)[number] | null = null;
    let placeId: string | null = null;
    for (const peak of peaks) {
      const pid = pairedPlaceIdFromFiles(peak.slug);
      if (pid) {
        paired = peak;
        placeId = pid;
        break;
      }
    }
    assert.ok(paired && placeId, 'expected at least one list-pairs entry');
    const place = allMountainPlacesFromFiles().find((row) => row.id === placeId);
    assert.ok(place);
    const expected = mountainWeatherPath(place!.state, place!.sectionId, place!.id);
    assert.equal(expected, placeHref(place!.id));
    assert.ok(expected.startsWith('/places/'));
    const collection = await challengePeaksGeoJson();
    const feature = collection.features.find((f) => f.properties?.slug === paired!.slug);
    assert.equal(feature?.properties?.forecastHref, expected);
    assert.equal(feature?.properties?.placeId, placeId);
  });

  test('paired mountain shorts come from catalog_mountain_peaks', async () => {
    const shorts = await loadChallengeListShortsByPlaceId();
    assert.deepEqual(shorts['mount-marcy'], ['ADK 46']);
  });

  test('unified Hike legend row defaults on with 148 count id', () => {
    const spec = unifiedCollapsedRowSpec('challenge_peaks');
    assert.ok(spec);
    assert.equal(spec!.label, 'Peaks');
    assert.equal(spec!.detail, '148 challenge peaks · ADK 46 · Catskills · NH 48');
    assert.deepEqual(spec!.memberIds, ['challenge_peaks']);
  });
});
