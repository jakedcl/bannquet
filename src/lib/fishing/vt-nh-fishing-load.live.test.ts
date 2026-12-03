import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FISHING_BATTENKILL_TEST_BBOX } from './fishing-gis-types';
import { FISHING_WHITE_MOUNTAINS_TEST_BBOX } from './fishing-gis-types';
import { loadNhFishing } from './nh-fishing';
import { loadVtFishing } from './vt-fishing';

describe('VT/NH fishing loaders', () => {
  test('Battenkill VT layers load', async () => {
    const body = await loadVtFishing({ bbox: FISHING_BATTENKILL_TEST_BBOX, zoom: 11 });
    assert.ok((body.counts.fishing_access ?? 0) >= 2);
    assert.ok((body.counts.special_regulation ?? 0) >= 1);
  });

  test('White Mountains NH stocking and access', async () => {
    const body = await loadNhFishing({ bbox: FISHING_WHITE_MOUNTAINS_TEST_BBOX, zoom: 11 });
    assert.ok((body.counts.fishing_access ?? 0) >= 3);
    assert.ok((body.counts.stocked_stream ?? 0) >= 1);
  });
});