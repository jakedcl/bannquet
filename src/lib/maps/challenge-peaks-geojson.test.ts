import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { allPeaks } from '@/lib/challenges';
import { pairedPlaceId } from '@/lib/mountains';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import { challengePeakMapCount, challengePeaksGeoJson } from '@/lib/maps/challenge-peaks-geojson';
import { unifiedCollapsedRowSpec } from '@/lib/maps/unified-map-legend-rows';

describe('challenge peaks map geojson', () => {
  test('loader exposes all list peaks', () => {
    const peaks = allPeaks();
    assert.equal(challengePeakMapCount(), peaks.length);
    assert.equal(challengePeakMapCount(), 148);
    const collection = challengePeaksGeoJson();
    assert.equal(collection.features.length, peaks.length);
    const slugs = new Set(collection.features.map((f) => f.properties?.slug));
    for (const peak of peaks) assert.ok(slugs.has(peak.slug));
  });

  test('paired peaks carry the weather place href', () => {
    const paired = allPeaks().find((peak) => pairedPlaceId(peak.slug));
    assert.ok(paired, 'expected at least one list-pairs entry');
    const placeId = pairedPlaceId(paired!.slug)!;
    const place = allMountainPlaces().find((row) => row.id === placeId);
    assert.ok(place);
    const expected = mountainWeatherPath(place!.state, place!.sectionId, place!.id);
    const feature = challengePeaksGeoJson().features.find((f) => f.properties?.slug === paired!.slug);
    assert.equal(feature?.properties?.forecastHref, expected);
  });

  test('unified Hike legend row defaults on with 148 count id', () => {
    const spec = unifiedCollapsedRowSpec('challenge_peaks');
    assert.ok(spec);
    assert.equal(spec!.label, 'Peaks');
    assert.equal(spec!.detail, '148 challenge peaks · ADK 46 · Catskills · NH 48');
    assert.deepEqual(spec!.memberIds, ['challenge_peaks']);
  });
});