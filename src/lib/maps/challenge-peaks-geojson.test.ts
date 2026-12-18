import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { allPeaksFromFiles } from '@/lib/catalog/import/challenges-from-files';
import { pairedPlaceIdFromFiles } from '@/lib/catalog/import/mountains-from-files';
import { allMountainPlacesFromFiles } from '@/lib/mountain-weather/places-from-files';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import { unifiedCollapsedRowSpec } from '@/lib/maps/unified-map-legend-rows';

describe('challenge peaks map geojson', () => {
  test('catalog lists 148 challenge peaks', () => {
    const peaks = allPeaksFromFiles();
    assert.equal(peaks.length, 148);
    const slugs = new Set(peaks.map((p) => p.slug));
    assert.equal(slugs.size, peaks.length);
  });

  test('paired peaks resolve to a weather place href from files', () => {
    const peaks = allPeaksFromFiles();
    let paired = null as (typeof peaks)[number] | null;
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
    assert.ok(expected.startsWith('/weather/'));
  });

  test('unified Hike legend row defaults on with 148 count id', () => {
    const spec = unifiedCollapsedRowSpec('challenge_peaks');
    assert.ok(spec);
    assert.equal(spec!.label, 'Peaks');
    assert.equal(spec!.detail, '148 challenge peaks · ADK 46 · Catskills · NH 48');
    assert.deepEqual(spec!.memberIds, ['challenge_peaks']);
  });
});