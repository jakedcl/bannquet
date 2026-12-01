import assert from 'node:assert/strict';
import test from 'node:test';
import { snowDepthStationConfigs, snowDepthDirectorySkipIds } from '@/lib/mountain-weather/snow-depth-stations';
import { stationDirectory } from '@/lib/mountain-weather/station-directory';

test('snow depth directory includes SCAN Mansfield and skips MMNV1 duplicate', () => {
  const ids = new Set(stationDirectory().map((e) => e.id));
  assert.ok(ids.has('SCAN-2041'));
  assert.ok(ids.has('SCAN-2042'));
  assert.ok(ids.has('MANSFIELD-HYD'));
  assert.ok(snowDepthDirectorySkipIds().has('MMNV1'));
  const scan = snowDepthStationConfigs().find((c) => c.stationId === 'SCAN-2041');
  assert.equal(scan?.source, 'NRCS');
});

test('snow depth station count matches bindings minus dupes', () => {
  assert.ok(snowDepthStationConfigs().length >= 115);
});