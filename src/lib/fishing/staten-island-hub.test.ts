import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  STATEN_ISLAND_AREA_STATION_IDS,
  STATEN_ISLAND_SHORE_SPOTS,
  fishingHubHref,
  statenIslandAreaStations,
  statenIslandStationBoardHref,
} from '@/lib/fishing/staten-island-hub';

describe('statenIslandAreaStations', () => {
  it('lists all five legacy Staten Island–area tide stations with slugs', () => {
    const stations = statenIslandAreaStations();
    assert.equal(stations.length, STATEN_ISLAND_AREA_STATION_IDS.length);
    assert.deepEqual(
      stations.map((place) => place.id).sort(),
      [...STATEN_ISLAND_AREA_STATION_IDS].sort(),
    );
    for (const place of stations) {
      assert.ok(place.slug, `expected slug for ${place.id}`);
    }
  });

  it('builds one-click hub and saltwater links for each station', () => {
    const greatKills = statenIslandAreaStations().find((place) => place.id === '8519436');
    assert.ok(greatKills);
    assert.equal(fishingHubHref(greatKills), '/fishing?station=great-kills');
    assert.equal(statenIslandStationBoardHref(greatKills), '/fishing/saltwater?station=great-kills&state=ny');
  });
});

describe('STATEN_ISLAND_SHORE_SPOTS', () => {
  it('includes thirteen curated shore access pages', () => {
    assert.equal(STATEN_ISLAND_SHORE_SPOTS.length, 13);
    assert.ok(STATEN_ISLAND_SHORE_SPOTS.every((spot) => spot.lat && spot.lon));
  });
});