import assert from 'node:assert/strict';
import test from 'node:test';
import { stationCompactTag } from '@/lib/mountain-weather/place-station-compact';
import type { PlaceStationLink } from '@/lib/mountain-weather/place-stations';

function link(overrides: Pick<PlaceStationLink, 'distanceMi' | 'stationLowerByFt'>): PlaceStationLink {
  return {
    station: {
      id: 'x',
      name: 'Test',
      source: 'NWS',
      state: 'NY',
      tag: 'Summit',
      elevationFt: 4000,
    } as unknown as PlaceStationLink['station'],
    distanceMi: overrides.distanceMi,
    stationElevationFt: null,
    stationLowerByFt: overrides.stationLowerByFt ?? null,
    atPlace: false,
    approximate: false,
  };
}

test('stationCompactTag formats mi and elevation delta', () => {
  assert.equal(stationCompactTag(link({ distanceMi: 0.4, stationLowerByFt: 180 })), '0.4 mi · -180 ft');
  assert.equal(stationCompactTag(link({ distanceMi: 2, stationLowerByFt: -200 })), '2 mi · +200 ft');
  assert.equal(stationCompactTag(link({ distanceMi: 0.05, stationLowerByFt: 20 })), '0 mi');
});