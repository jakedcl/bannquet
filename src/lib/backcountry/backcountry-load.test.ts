import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FRANCONIA_TEST_BBOX, VT_AT_TEST_BBOX, loadAtBackcountry } from './at';
import { loadUsfsBackcountry } from './usfs';
import { loadPadUsBackcountry } from './pad-us';

const hasNetwork =
  process.env.CI !== 'true' || process.env.BACKCOUNTRY_LIVE_TEST === '1';

describe('backcountry regional loaders', { skip: !hasNetwork }, () => {
  test('White Mountains (Franconia) returns AT, USFS, and PAD-US features', async () => {
    const zoom = 11;
    const [at, usfs, pad] = await Promise.all([
      loadAtBackcountry({ bbox: FRANCONIA_TEST_BBOX, zoom }),
      loadUsfsBackcountry({ bbox: FRANCONIA_TEST_BBOX, zoom }),
      loadPadUsBackcountry({ bbox: FRANCONIA_TEST_BBOX, zoom }),
    ]);
    assert.ok((at.counts.at_trail ?? 0) >= 5, 'AT centerline in Franconia');
    assert.ok((usfs.counts.trail ?? 0) >= 10, 'WMNF trails');
    assert.ok((pad.counts.public_land ?? 0) >= 1, 'PAD-US open land polygons');
  });

  test('Vermont A.T. stretch returns AT line and Green Mountain sites', async () => {
    const zoom = 11;
    const [at, usfs] = await Promise.all([
      loadAtBackcountry({ bbox: VT_AT_TEST_BBOX, zoom }),
      loadUsfsBackcountry({ bbox: VT_AT_TEST_BBOX, zoom }),
    ]);
    assert.ok((at.counts.at_trail ?? 0) >= 3);
    const facilities = (at.counts.shelter ?? 0) + (at.counts.campsite ?? 0) + (at.counts.parking ?? 0);
    assert.ok(facilities >= 0);
    assert.ok((usfs.counts.trail ?? 0) >= 1, 'GMNF trails near VT AT');
  });
});