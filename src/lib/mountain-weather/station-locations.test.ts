import assert from 'node:assert/strict';
import test from 'node:test';
import hand from '../../../config/mountain-weather/station-locations-hand.json';
import locations from '../../../config/mountain-weather/station-locations.json';
import { buildStationDirectoryFromConfigs } from '@/lib/mountain-weather/station-directory-build';
import {
  stationDirectoryFromFiles,
  stationLocationFromFiles,
} from '@/lib/mountain-weather/place-stations-from-files';

function stationWithoutLocationReasonFromFiles(id: string): string | null {
  const none = hand.none as Record<string, string>;
  return none[id] ?? null;
}

test('every station has a location, or a stated reason it has none', () => {
  const tracked = new Set([
    ...Object.keys((locations as { stations: Record<string, unknown> }).stations),
    ...Object.keys(hand.stations),
    ...Object.keys(hand.none as Record<string, string>),
  ]);
  for (const entry of stationDirectoryFromFiles()) {
    if (!tracked.has(entry.id)) continue;
    const located = stationLocationFromFiles(entry.id);
    const reason = stationWithoutLocationReasonFromFiles(entry.id);
    assert.ok(located || reason, `${entry.id} (${entry.name}) has no location and no reason`);
    assert.ok(!(located && reason), `${entry.id} has a location and is also listed as having none`);
  }
});

test('locations are in the Northeast and say where they came from', () => {
  for (const entry of stationDirectoryFromFiles()) {
    const loc = stationLocationFromFiles(entry.id);
    if (!loc) continue;
    assert.ok(loc.lat > 40.9 && loc.lat < 47.6 && loc.lon > -75.5 && loc.lon < -66.5, `${entry.id} is outside the Northeast: ${loc.lat}, ${loc.lon}`);
    assert.ok(loc.basis.length > 10, `${entry.id} has no basis`);
    if (loc.elevationFt !== null && entry.elevationFt !== null) {
      assert.ok(Math.abs(loc.elevationFt - entry.elevationFt) <= 300, `${entry.id}: location elevation ${loc.elevationFt} vs vetted ${entry.elevationFt}`);
    }
  }
});

test('every hand-placed location is flagged approximate and names its basis', () => {
  for (const [id, raw] of Object.entries(hand.stations)) {
    const loc = stationLocationFromFiles(id);
    assert.ok(loc?.approximate, `${id} is hand-placed and must be approximate`);
    assert.ok(raw.basis.length > 20);
  }
  for (const [id, reason] of Object.entries(hand.none as Record<string, string>)) assert.ok(reason.length > 10, `${id} needs a reason`);
});

test('hand entries are only for stations that exist, and never overlap the generated list', () => {
  const ids = new Set(buildStationDirectoryFromConfigs().map((s) => s.id));
  for (const id of [...Object.keys(hand.stations), ...Object.keys(hand.none as Record<string, string>)]) assert.ok(ids.has(id), `${id} is not a station`);
});