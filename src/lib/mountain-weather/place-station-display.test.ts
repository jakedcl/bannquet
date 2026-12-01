import assert from 'node:assert/strict';
import test from 'node:test';
import { distanceKmFromMi, stationDistanceFlags, stationPlacementLine } from '@/lib/mountain-weather/place-station-display';
import type { PlaceStationLink } from '@/lib/mountain-weather/place-stations';
import type { StationEntry } from '@/lib/mountain-weather/station-directory';

function link(overrides: Partial<PlaceStationLink> & { distanceMi: number }): PlaceStationLink {
  const station = {
    id: 'TEST',
    name: 'Test Station',
    source: 'NWS' as const,
    tag: 'Summit',
    state: 'NH',
    elevationFt: 3000,
  } satisfies StationEntry;
  return {
    station,
    stationElevationFt: 3000,
    stationLowerByFt: 500,
    atPlace: false,
    approximate: false,
    ...overrides,
  };
}

test('distance km is derived from the same mile great-circle measure', () => {
  assert.equal(distanceKmFromMi(10), 16.1);
});

test('flags distant stations beyond 15 km', () => {
  const flags = stationDistanceFlags(link({ distanceMi: 10 }));
  assert.equal(flags.farFromPlace, true);
  assert.equal(stationDistanceFlags(link({ distanceMi: 8 })).farFromPlace, false);
});

test('placement line names km and mi from the place pin', () => {
  const line = stationPlacementLine(link({ distanceMi: 2.7 }), { isBase: false });
  assert.match(line, /4\.3 km \(2\.7 mi\) from this summit/);
  assert.doesNotMatch(line, /distant — not a local reading/);
});