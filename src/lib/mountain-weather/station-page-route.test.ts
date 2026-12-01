import assert from 'node:assert/strict';
import test from 'node:test';
import { stationForPageParam } from '@/lib/mountain-weather/station-page-route';
import { findStation } from '@/lib/mountain-weather/station-directory';

test('stationForPageParam matches findStation after decoding', () => {
  const entry = findStation('KMWN');
  assert.ok(entry);
  assert.equal(stationForPageParam('KMWN')?.id, 'KMWN');
  assert.equal(stationForPageParam('kmwn')?.id, 'KMWN');
});

test('unknown and empty station ids do not resolve (station page is 404)', () => {
  for (const raw of ['', '   ', 'not-a-station-id', 'SB-SUMMIT-STAKE', '______']) {
    assert.equal(stationForPageParam(raw), null, raw);
  }
});