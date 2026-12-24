import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { allPeaksFromFiles } from '@/lib/catalog/import/challenges-from-files';
import { pairedPlaceIdFromFiles } from '@/lib/catalog/import/mountains-from-files';
import { challengePeaksGeoJson } from '@/lib/maps/challenge-peaks-geojson';
import {
  challengePeaksLayerFilter,
  challengePeaksStandaloneFilter,
  challengePeaksVisibleOnMap,
} from '@/lib/maps/challenge-peaks-map-sync';

describe('challenge peaks map sync', () => {
  test('geojson carries placeId for paired list summits', async () => {
    const collection = await challengePeaksGeoJson();
    const peaks = allPeaksFromFiles();
    let pairedSlug: string | null = null;
    for (const peak of peaks) {
      if (pairedPlaceIdFromFiles(peak.slug)) {
        pairedSlug = peak.slug;
        break;
      }
    }
    assert.ok(pairedSlug);
    const feature = collection.features.find((row) => row.properties?.slug === pairedSlug);
    assert.ok(feature?.properties?.placeId);
  });

  test('standalone filter hides paired summits when mountain places are on', async () => {
    const collection = await challengePeaksGeoJson();
    const pairedCount = collection.features.filter((row) => {
      const placeId = row.properties?.placeId;
      return typeof placeId === 'string' && placeId.length > 0;
    }).length;
    assert.ok(pairedCount > 0);
    assert.ok(challengePeaksLayerFilter(true));
    assert.ok(Array.isArray(challengePeaksStandaloneFilter()));
    assert.equal(challengePeaksVisibleOnMap(collection, true), collection.features.length - pairedCount);
    assert.equal(challengePeaksVisibleOnMap(collection, false), collection.features.length);
  });
});
