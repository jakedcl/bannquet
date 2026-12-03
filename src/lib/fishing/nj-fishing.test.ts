import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  njCloseToHomeDetail,
  njCloseToHomeKind,
  njConsumptionAdvisoryDetail,
  njPublicAccessKind,
  njStockedRegulation,
} from './fishing-detail';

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
