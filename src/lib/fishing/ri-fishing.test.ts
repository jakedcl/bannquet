import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { riAccessDetail, riAccessKind, riCrmcDetail } from './fishing-detail';
import { FISHING_BERKSHIRES_TEST_BBOX, FISHING_RHODE_ISLAND_TEST_BBOX } from './fishing-gis-types';
import { loadRiFishing } from './ri-fishing';

describe('RI DEM detail helpers', () => {
  test('access type maps ramp vs general access', () => {
    assert.equal(riAccessKind({ TYPE: 'trailer ramp' }), 'boat_launch');
    assert.equal(riAccessKind({ TYPE: 'fishing access' }), 'fishing_access');
  });
  test('access detail includes water and ramp text', () => {
    assert.ok(riAccessDetail({ Wat_Ttp: 'Fresh', RMP_CNS: 'Concrete plank ramp' }).includes('Fresh'));
    assert.ok(riCrmcDetail({ Town: 'Newport', Means_of_A: 'Path' }).includes('Newport'));
  });
});

const hasNetwork = process.env.CI !== 'true' || process.env.FISHING_LIVE_TEST === '1';
const BUDGET_BYTES = 250 * 1024;
const RI_FEATURE_CAP = 900;

describe('RI fishing loader (live)', { skip: !hasNetwork }, () => {
  const sized = async (bbox: string, zoom: number) => {
    const body = await loadRiFishing({ bbox, zoom });
    return { body, bytes: JSON.stringify(body).length };
  };

  test('nearly statewide: access, stocked waters, coastal; under budget', async () => {
    const { body, bytes } = await sized(FISHING_RHODE_ISLAND_TEST_BBOX, 11);
    assert.ok((body.counts.fishing_access ?? 0) + (body.counts.boat_launch ?? 0) >= 1);
    assert.ok((body.counts.stocked_stream ?? 0) + (body.counts.stocked_lake ?? 0) >= 1);
    assert.ok((body.counts.coastal_access ?? 0) >= 1);
    assert.ok(body.features.length < RI_FEATURE_CAP, `too many features: ${body.features.length}`);
    assert.ok(bytes < BUDGET_BYTES, `${bytes} bytes`);
  });

  test('API zoom bucket 10 (client 11) stays under budget without duplicate stocking pins', async () => {
    const { body, bytes } = await sized(FISHING_RHODE_ISLAND_TEST_BBOX, 10);
    assert.ok((body.counts.stocked_stream ?? 0) + (body.counts.stocked_lake ?? 0) >= 1);
    assert.equal(body.counts.stocked_water ?? 0, 0);
    assert.ok(bytes < BUDGET_BYTES, `${bytes} bytes`);
  });

  test('every feature is RI with source note and https link', async () => {
    const { body } = await sized(FISHING_RHODE_ISLAND_TEST_BBOX, 11);
    for (const f of body.features) {
      assert.equal(f.properties.state, 'RI');
      assert.equal(f.properties.source, 'ri');
      assert.ok(f.properties.sourceNote);
      assert.ok(f.properties.href.startsWith('https://'));
    }
  });

  test('outside Rhode Island is empty', async () => {
    assert.equal((await loadRiFishing({ bbox: '-73.20,41.55,-72.70,41.95', zoom: 11 })).features.length, 0);
    assert.equal((await loadRiFishing({ bbox: FISHING_BERKSHIRES_TEST_BBOX, zoom: 11 })).features.length, 0);
  });
});