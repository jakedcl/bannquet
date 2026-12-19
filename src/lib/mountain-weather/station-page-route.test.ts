import assert from 'node:assert/strict';
import test from 'node:test';
import { stationForPageParamFromConfigs } from '@/lib/mountain-weather/station-page-route-from-files';

test('stationForPageParamFromConfigs matches directory after decoding', () => {
  assert.ok(stationForPageParamFromConfigs('KMWN'));
  assert.equal(stationForPageParamFromConfigs('KMWN')?.id, 'KMWN');
  assert.equal(stationForPageParamFromConfigs('kmwn')?.id, 'KMWN');
});

test('unknown and empty station ids do not resolve (station page is 404)', () => {
  for (const raw of ['', '   ', 'not-a-station-id', 'SB-SUMMIT-STAKE', '______']) {
    assert.equal(stationForPageParamFromConfigs(raw), null, raw);
  }
});