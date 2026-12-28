import assert from 'node:assert/strict';
import test from 'node:test';
import { allMountainPlacesFromFiles } from '@/lib/mountain-weather/places-from-files';
import { MOUNTAIN_GAUGES } from '@/lib/fishing/gauges';
import { SHORE_SPOTS } from '@/lib/fishing/shore-spots';
import { freshwaterPlaceDisplayName, isFreshwaterPlaceSite } from '@/lib/fishing/freshwater-place';
import { buildPoiBrowseRowsFromSeed, countPoiByKind } from '@/lib/poi-browse-data';
import { poiDirectoryMapPins } from '@/lib/poi-directory-map';

test('curated POI directory counts', () => {
  const rows = buildPoiBrowseRowsFromSeed();
  const counts = countPoiByKind(rows);
  assert.equal(counts.mountain, allMountainPlacesFromFiles().length);
  assert.equal(counts.freshwater, MOUNTAIN_GAUGES.filter((gauge) => isFreshwaterPlaceSite(gauge.site)).length);
  for (const gauge of MOUNTAIN_GAUGES) {
    const name = freshwaterPlaceDisplayName(gauge.site);
    assert.ok(!/^USGS \d+$/.test(name), gauge.site);
  }
  const seededFresh = rows.filter((row) => row.kind === 'freshwater');
  assert.ok(seededFresh.every((row) => !/^USGS \d+$/.test(row.name)));
  assert.ok(counts.saltwater >= SHORE_SPOTS.length);
  assert.equal(rows.length, counts.mountain + counts.freshwater + counts.saltwater);
  assert.ok(poiDirectoryMapPins(rows).length > counts.mountain);
});