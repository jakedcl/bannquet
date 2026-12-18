import assert from 'node:assert/strict';
import test from 'node:test';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { MOUNTAIN_GAUGES } from '@/lib/fishing/gauges';
import { SHORE_SPOTS } from '@/lib/fishing/shore-spots';
import { buildPoiBrowseRowsFromSeed, countPoiByKind } from '@/lib/poi-browse-data';
import { poiDirectoryMapPins } from '@/lib/poi-directory-map';

test('curated POI directory counts', () => {
  const rows = buildPoiBrowseRowsFromSeed();
  const counts = countPoiByKind(rows);
  assert.equal(counts.mountain, allMountainPlaces().length);
  assert.equal(counts.freshwater, MOUNTAIN_GAUGES.length);
  assert.ok(counts.saltwater >= SHORE_SPOTS.length);
  assert.equal(rows.length, counts.mountain + counts.freshwater + counts.saltwater);
  assert.ok(poiDirectoryMapPins(rows).length > counts.mountain);
});