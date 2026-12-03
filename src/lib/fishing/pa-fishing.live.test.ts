import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FISHING_POCONOS_TEST_BBOX, FISHING_SPRING_CREEK_TEST_BBOX } from './fishing-gis-types';
import { loadPaFishing } from './pa-fishing';

// Recorded from PASDA PAFishBoat and the PFBC access layer (1 Dec 2026).

const BUDGET_BYTES = 250 * 1024;

describe('PA fishing loader (live)', () => {
  const sized = async (bbox: string, zoom: number) => {
    const body = await loadPaFishing({ bbox, zoom });
    return { body, bytes: JSON.stringify(body).length };
  };

  test('Poconos: access, wild, stocked and special regulation; under the size budget', async () => {
    const { body, bytes } = await sized(FISHING_POCONOS_TEST_BBOX, 11);
    assert.ok((body.counts.boat_launch ?? 0) + (body.counts.fishing_access ?? 0) >= 3);
    assert.ok((body.counts.wild_trout_stream ?? 0) >= 1);
    assert.ok((body.counts.stocked_stream ?? 0) >= 1);
    assert.ok((body.counts.special_regulation ?? 0) >= 1);
    assert.ok(bytes < BUDGET_BYTES, `${bytes} bytes`);
  });
  test('Spring Creek: Class A, hatcheries and natural reproduction; under the size budget at zoom 11 and 12', async () => {
    for (const zoom of [11, 12]) {
      const { body, bytes } = await sized(FISHING_SPRING_CREEK_TEST_BBOX, zoom);
      assert.ok((body.counts.wild_trout_stream ?? 0) >= 10);
      assert.ok((body.counts.trout_reproduction ?? 0) >= 1);
      assert.ok((body.counts.fishing_facility ?? 0) >= 2, 'Benner Spring and Bellefonte hatcheries');
      assert.ok(bytes < BUDGET_BYTES, `zoom ${zoom}: ${bytes} bytes`);
    }
  });
  test('statewide PA view includes all 13 hatcheries at zoom 8', async () => {
    const body = await loadPaFishing({ bbox: '-80.55,39.72,-74.69,42.52', zoom: 8 });
    assert.equal(body.counts.fishing_facility ?? 0, 13);
  });
  test('natural reproduction stays off below zoom 11 and is capped', async () => {
    const low = await loadPaFishing({ bbox: FISHING_POCONOS_TEST_BBOX, zoom: 10 });
    assert.equal(low.counts.trout_reproduction ?? 0, 0);
    const high = await loadPaFishing({ bbox: '-77.5,40.5,-76.5,41.5', zoom: 11 });
    assert.ok((high.counts.trout_reproduction ?? 0) <= 800);
  });
  test('every feature has a source line and no Google link', async () => {
    const { body } = await sized(FISHING_POCONOS_TEST_BBOX, 11);
    for (const f of body.features) {
      assert.ok(f.properties.sourceNote, `${f.properties.kind} ${f.properties.name}`);
      assert.equal(f.properties.state, 'PA');
      assert.ok(!f.properties.href.includes('google.com'));
      assert.ok(
        f.properties.href.startsWith('https://www.pa.gov/') || f.properties.href.startsWith('https://fishandboat.com/'),
        f.properties.href,
      );
      if (f.properties.kind === 'fishing_facility') {
        assert.ok(f.properties.sourceNote?.includes('hatcheries'));
        assert.ok(f.properties.detail?.includes('State fish hatchery'));
      }
    }
  });
  test('Ohio and New York are empty', async () => {
    assert.equal((await loadPaFishing({ bbox: '-81.0,40.8,-80.6,41.1', zoom: 11 })).features.length, 0);
    assert.equal((await loadPaFishing({ bbox: '-74.05,44.15,-73.65,44.45', zoom: 11 })).features.length, 0);
  });
});
