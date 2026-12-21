import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { allPeaksFromFiles } from '@/lib/catalog/import/challenges-from-files';
import { pairedPlaceIdFromFiles } from '@/lib/catalog/import/mountains-from-files';
import { allMountainPlacesFromFiles } from '@/lib/mountain-weather/places-from-files';
import { mountainWeatherPath, placeHref } from '@/lib/mountain-weather/slugs';
import { challengePeakMapCount, challengePeaksGeoJson } from '@/lib/maps/challenge-peaks-geojson';
import { unifiedCollapsedRowSpec } from '@/lib/maps/unified-map-legend-rows';

describe('challenge peaks map geojson', () => {
  test('loader exposes all list peaks', () => {
    const peaks = allPeaksFromFiles();
    assert.equal(challengePeakMapCount(), peaks.length);
    assert.equal(challengePeakMapCount(), 148);
    const collection = challengePeaksGeoJson();
    assert.equal(collection.features.length, peaks.length);
    const slugs = new Set(collection.features.map((f) => f.properties?.slug));
    for (const peak of peaks) assert.ok(slugs.has(peak.slug));
  });

  test('paired peaks carry the mountain place href', () => {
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
    const collection = challengePeaksGeoJson();
    const feature = collection.features.find((f) => f.properties?.slug === paired!.slug);
    assert.equal(feature?.properties?.forecastHref, expected);
    assert.equal(feature?.properties?.placeId, placeId);
  });

  test('unified Hike legend row defaults on with 148 count id', () => {
    const spec = unifiedCollapsedRowSpec('challenge_peaks');
    assert.ok(spec);
    assert.equal(spec!.label, 'Peaks');
    assert.equal(spec!.detail, '148 challenge peaks · ADK 46 · Catskills · NH 48');
    assert.deepEqual(spec!.memberIds, ['challenge_peaks']);
  });
});