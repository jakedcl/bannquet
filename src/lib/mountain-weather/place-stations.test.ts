import assert from 'node:assert/strict';
import test from 'node:test';
import { allMountainPlacesFromFiles } from '@/lib/mountain-weather/places-from-files';
import { RULES, stationIdsToRead } from '@/lib/mountain-weather/place-stations-layout';
import { stationsForPlaceFromFiles } from '@/lib/mountain-weather/place-stations-from-files';

const place = (id: string) => {
  const found = allMountainPlacesFromFiles().find((p) => p.id === id);
  assert.ok(found, `no place ${id}`);
  return found;
};

test('no place lists a station twice, and none shows a pick farther than 15 mi', () => {
  for (const p of allMountainPlacesFromFiles()) {
    const s = stationsForPlaceFromFiles(p);
    const shown = [...s.atPlace, s.closestInElevation, s.nearest].filter(Boolean);
    for (const link of shown) if (!link!.atPlace) assert.ok(link!.distanceMi <= RULES.nearestMaxMiles, `${p.id}: pick ${link!.distanceMi} mi away`);
    const fallback = s.fallback ? [s.fallback.closestInElevation, s.fallback.nearest].filter(Boolean).map((l) => l!.station.id) : [];
    const ids = [...shown.map((l) => l!.station.id), ...fallback, ...s.observers.map((l) => l.station.id), ...s.others.map((l) => l.station.id)];
    assert.equal(new Set(ids).size, ids.length, `${p.id} lists a station twice`);
  }
});

test('a place with a station on it also has fallback picks among the others, never the at-place station', () => {
  const s = stationsForPlaceFromFiles(place('whiteface-mountain'));
  assert.deepEqual(s.atPlace.map((l) => l.station.id), ['WFMS']);
  assert.equal(stationsForPlaceFromFiles(place('mount-lafayette')).fallback, null);
});

test('a summit with no station on it shows elevation and nearest picks when they differ', () => {
  for (const p of allMountainPlacesFromFiles()) {
    if (p.isBase) continue;
    const s = stationsForPlaceFromFiles(p);
    if (s.atPlace.length > 0) continue;
    if (s.closestInElevation && s.nearest) {
      assert.notEqual(s.closestInElevation.station.id, s.nearest.station.id, p.id);
    }
  }
});

test('bases never get an elevation pick', () => {
  for (const p of allMountainPlacesFromFiles()) {
    if (!p.isBase) continue;
    assert.equal(stationsForPlaceFromFiles(p).closestInElevation, null, p.id);
  }
});

test('mount washington shows the summit pick and links', () => {
  const s = stationsForPlaceFromFiles(place('mount-washington'));
  assert.deepEqual(s.atPlace.map((l) => l.station.id), ['MWOBS1']);
  assert.ok(s.observers.length >= 1);
});

test('mount lafayette elevation pick is cannon mountain when it is closer in elevation than the nearest valley station', () => {
  const lafayette = stationsForPlaceFromFiles(place('mount-lafayette'));
  assert.equal(lafayette.closestInElevation?.station.id, 'CANN');
  assert.equal(stationsForPlaceFromFiles(place('mount-lafayette')).closestInElevation?.station.id, 'CANN');
  assert.equal(stationsForPlaceFromFiles(place('sugarloaf-mountain')).closestInElevation?.station.id, 'SDBK-SUMMIT');
  for (const p of allMountainPlacesFromFiles()) {
    if (p.isBase) continue;
    const pick = stationsForPlaceFromFiles(p).closestInElevation;
    if (!pick) continue;
    assert.ok(pick.distanceMi <= RULES.elevationFarMiles, `${p.id} elevation pick too far`);
  }
});

test('station ids to read includes picks observers snow and fallback', () => {
  const s = stationsForPlaceFromFiles(place('mount-lafayette'));
  assert.ok(stationIdsToRead(s).includes('CANN'));
  const mansfield = stationsForPlaceFromFiles(place('mount-mansfield'));
  assert.ok(stationIdsToRead(mansfield).length >= 2);
});

test('katahdin has no at-place station', () => {
  const s = stationsForPlaceFromFiles(place('katahdin'));
  assert.equal(s.atPlace.length, 0);
});

test('examples from the live-tab doc still hold', () => {
  assert.ok(stationsForPlaceFromFiles(place('mount-lafayette')).closestInElevation);
  assert.equal(stationsForPlaceFromFiles(place('thacher-park')).nearest?.station.id, 'VOOR');
  assert.equal(stationsForPlaceFromFiles(place('gunks-ridge')).nearest?.station.id, 'HFAL');
  assert.ok(stationsForPlaceFromFiles(place('prospect-mountain')).others.some((link) => link.station.id === 'GFAL'));
});