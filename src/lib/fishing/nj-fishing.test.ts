import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  njCloseToHomeDetail,
  njCloseToHomeKind,
  njConsumptionAdvisoryDetail,
  njPublicAccessKind,
  njStockedRegulation,
} from './fishing-detail';
import { FISHING_NORTH_JERSEY_TEST_BBOX, FISHING_SANDY_HOOK_TEST_BBOX } from './fishing-gis-types';
import { loadNjFishing } from './nj-fishing';

const RAMP = { BOAT_RAMP: 'Y', CAR_TOP_LAUNCH: 'N', OUTBOARD_ALLOWED: 'Y', PERMIT_REQ: 'N', OWNER: 'State', ACRES: 45 };
const SHORE = { BOAT_RAMP: 'N', CAR_TOP_LAUNCH: 'Y', OUTBOARD_ALLOWED: 'N', PERMIT_REQ: 'N', OWNER: 'County', ACRES: 12 };

describe('NJ Great Fishing Close to Home', () => {
  test('boat ramp vs general access', () => {
    assert.equal(njCloseToHomeKind(RAMP), 'boat_launch');
    assert.equal(njCloseToHomeKind(SHORE), 'fishing_access');
  });
  test('detail is plain language', () => {
    assert.ok(njCloseToHomeDetail(RAMP).includes('Boat ramp'));
    assert.ok(njCloseToHomeDetail(SHORE).includes('Car-top launch'));
  });
});

describe('NJ public access and advisories', () => {
  test('pier and launch mapping', () => {
    assert.equal(njPublicAccessKind({ PIER: 'Yes', BOATLNCH: 'No' }), 'fishing_pier');
    assert.equal(njPublicAccessKind({ PIER: 'No', BOATLNCH: 'Yes' }), 'boat_launch');
  });
  test('closures become regulation lines with check current regs', () => {
    const reg = njStockedRegulation('Seasonal closure March 15–April 10');
    assert.ok(reg.includes('Check current regs'));
  });
  test('consumption advisory is clearly not a fishing spot', () => {
    const detail = njConsumptionAdvisoryDetail({ SITETYPE: 'Lake' });
    assert.ok(detail.includes('not a fishing spot'));
    assert.ok(detail.toLowerCase().includes('check current fish consumption advisories'));
  });
});

const hasNetwork = process.env.CI !== 'true' || process.env.FISHING_LIVE_TEST === '1';
const BUDGET_BYTES = 250 * 1024;

describe('NJ fishing loader (live)', { skip: !hasNetwork }, () => {
  const sized = async (bbox: string, zoom: number) => {
    const body = await loadNjFishing({ bbox, zoom });
    return { body, bytes: JSON.stringify(body).length };
  };

  test('north Jersey: stocked waters and Close to Home; under budget', async () => {
    const { body, bytes } = await sized(FISHING_NORTH_JERSEY_TEST_BBOX, 11);
    assert.ok((body.counts.stocked_stream ?? 0) + (body.counts.stocked_lake ?? 0) >= 1);
    assert.ok((body.counts.fishing_access ?? 0) + (body.counts.boat_launch ?? 0) >= 1);
    assert.ok((body.counts.fish_consumption_advisory ?? 0) >= 1);
    assert.ok(bytes < BUDGET_BYTES, `${bytes} bytes`);
  });

  test('Sandy Hook: saltwater access without a dot carpet at z9', async () => {
    const { body, bytes } = await sized(FISHING_SANDY_HOOK_TEST_BBOX, 9);
    assert.ok((body.counts.coastal_access ?? 0) >= 1);
    assert.ok((body.features.length ?? 0) < 400, 'too many coastal dots at z9');
    assert.ok(bytes < BUDGET_BYTES, `${bytes} bytes`);
  });

  test('coastal zoom can show ocean areas and reefs', async () => {
    const body = await loadNjFishing({ bbox: FISHING_SANDY_HOOK_TEST_BBOX, zoom: 11 });
    const fills = (body.counts.ocean_fishing_area ?? 0) + (body.counts.artificial_reef ?? 0);
    assert.ok(fills >= 1);
  });

  test('every feature has source, state NJ, and an https link', async () => {
    const { body } = await sized(FISHING_NORTH_JERSEY_TEST_BBOX, 11);
    for (const f of body.features) {
      assert.ok(f.properties.sourceNote, f.properties.kind);
      assert.equal(f.properties.state, 'NJ');
      assert.ok(f.properties.href.startsWith('https://'));
      if (f.properties.kind === 'fish_consumption_advisory') {
        assert.ok(f.properties.detail?.toLowerCase().includes('advisory'));
      }
    }
  });

  test('outside New Jersey is empty', async () => {
    assert.equal((await loadNjFishing({ bbox: '-74.05,44.15,-73.65,44.45', zoom: 11 })).features.length, 0);
    assert.equal((await loadNjFishing({ bbox: '-73.20,41.55,-72.70,41.95', zoom: 11 })).features.length, 0);
  });
});