import assert from 'node:assert/strict';
import test from 'node:test';
import { cameraStationPins } from '@/lib/mountain-weather/stations-directory-map';
import { standaloneCameraDefs } from '@/lib/mountain-weather/stations-panel-data';
import { cameraStationRows } from '@/lib/mountain-weather/water-stations';
import { webcamPagePath } from '@/lib/mountain-weather/webcams';

test('every located standalone camera row has a map pin', async () => {
  const rows = cameraStationRows(await standaloneCameraDefs(), webcamPagePath);
  const located = rows.filter((row) => row.lat != null && row.lng != null);
  const pins = cameraStationPins(rows);
  assert.equal(
    pins.length,
    located.length,
    `expected ${located.length} pins, got ${pins.length}`,
  );
});