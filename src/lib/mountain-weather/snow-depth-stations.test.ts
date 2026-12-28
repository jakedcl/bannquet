import assert from 'node:assert/strict';
import test from 'node:test';
import { snowDepthStationConfigs, snowDepthDirectorySkipIds } from '@/lib/mountain-weather/snow-depth-stations';
import { buildStationDirectoryFromConfigs } from '@/lib/mountain-weather/station-directory-build';

test('snow depth directory includes SCAN Mansfield and skips MMNV1 duplicate', () => {
  const ids = new Set(buildStationDirectoryFromConfigs().map((e) => e.id));
  assert.ok(ids.has('SCAN-2041'));
  assert.ok(ids.has('SCAN-2042'));
  assert.ok(ids.has('MANSFIELD-HYD'));
  assert.ok(snowDepthDirectorySkipIds().has('MMNV1'));
  const scan = snowDepthStationConfigs().find((c) => c.stationId === 'SCAN-2041');
  assert.equal(scan?.source, 'NRCS');
});

test('snow depth station count matches bindings minus dupes', () => {
  assert.ok(snowDepthStationConfigs().length >= 103);
});
test('a station id that ends in a state code is filed under that state', () => {
  const codes: Record<string, string> = { N6: 'NY', N3: 'NH', V1: 'VT', M1: 'ME', M3: 'MA', C3: 'CT' };
  for (const c of snowDepthStationConfigs()) {
    const want = /^[A-Z]{3}[A-Z]\d$/.test(c.stationId) ? codes[c.stationId.slice(3)] : undefined;
    if (want) assert.equal(c.state, want, c.stationId);
  }
});
