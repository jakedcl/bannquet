import assert from 'node:assert/strict';
import test from 'node:test';
import { cameraStationPins } from '@/lib/mountain-weather/stations-directory-map';
import { standaloneCameraDefs } from '@/lib/mountain-weather/stations-panel-data';
import { cameraStationRows } from '@/lib/mountain-weather/water-stations';
import { webcamPagePath } from '@/lib/mountain-weather/webcams';

test('every standalone camera row has a map pin', () => {
  const rows = cameraStationRows(standaloneCameraDefs(), webcamPagePath);
  const pins = cameraStationPins(rows);
  const missing = rows.filter((row) => row.lat == null || row.lng == null);
  assert.equal(
    pins.length,
    rows.length,
    `expected ${rows.length} pins, got ${pins.length}; missing coords: ${missing.map((r) => r.id).join(', ')}`,
  );
});