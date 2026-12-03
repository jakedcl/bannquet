import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FISHING_BERKSHIRES_TEST_BBOX } from './fishing-gis-types';
import { loadMaFishing } from './ma-fishing';

// Recorded from the MassWildlife OFBA and stocking layers (1 Dec 2026).


describe('MA fishing loader (live)', () => {
  test('Berkshires: trout streams, access and dated stocking, each with a source note', async () => {
    const body = await loadMaFishing({ bbox: FISHING_BERKSHIRES_TEST_BBOX, zoom: 11 });
    assert.ok((body.counts.trout_stream ?? 0) > 100);
    assert.ok((body.counts.boat_launch ?? 0) >= 1);
    assert.ok((body.counts.stocked_water ?? 0) + (body.counts.stocking_planned ?? 0) >= 1);
    for (const f of body.features) {
      assert.ok(f.properties.sourceNote, `${f.properties.kind} ${f.properties.name} has no source note`);
      assert.equal(f.properties.state, 'MA');
    }
    for (const f of body.features.filter((x) => x.properties.kind === 'stocked_water')) {
      assert.match(f.properties.detail ?? '', /^Stocked [A-Z][a-z]{2} \d{1,2}, \d{4}/);
    }
  });
  test('Cape Cod: piers draw as piers, and it is not cut off by the state box', async () => {
    const body = await loadMaFishing({ bbox: '-70.5,41.55,-70.0,41.8', zoom: 11 });
    assert.ok((body.counts.fishing_pier ?? 0) >= 1);
    assert.ok((body.counts.boat_launch ?? 0) >= 1);
  });
  test('outside Massachusetts is empty', async () => {
    const body = await loadMaFishing({ bbox: '-74.05,44.15,-73.65,44.45', zoom: 11 });
    assert.equal(body.features.length, 0);
  });
});
