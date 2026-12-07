import assert from 'node:assert/strict';
import test from 'node:test';
import { allMountainPlaces } from './places';
import { RULES, stationIdsToRead, stationsForPlace } from './place-stations';

const place = (id: string) => {
  const found = allMountainPlaces().find((p) => p.id === id);
  assert.ok(found, `no place ${id}`);
  return found;
};

test('no place lists a station twice, and none shows a pick farther than 15 mi', () => {
  for (const p of allMountainPlaces()) {
    const s = stationsForPlace(p);
    const shown = [...s.atPlace, s.closestInElevation, s.nearest].filter(Boolean);
    for (const link of shown) if (!link!.atPlace) assert.ok(link!.distanceMi <= RULES.nearestMaxMiles, `${p.id}: pick ${link!.distanceMi} mi away`);
    const fallback = s.fallback ? [s.fallback.closestInElevation, s.fallback.nearest].filter(Boolean).map((l) => l!.station.id) : [];
    const ids = [...shown.map((l) => l!.station.id), ...fallback, ...s.observers.map((l) => l.station.id), ...s.others.map((l) => l.station.id)];
    assert.equal(new Set(ids).size, ids.length, `${p.id} lists a station twice`);
  }
});

test('a place with a station on it also has fallback picks among the others, never the at-place station', () => {
  const s = stationsForPlace(place('whiteface-mountain'));
  assert.deepEqual(s.atPlace.map((l) => l.station.id), ['WFMS']);
  assert.ok(s.fallback?.closestInElevation || s.fallback?.nearest);
  for (const link of [s.fallback?.closestInElevation, s.fallback?.nearest]) if (link) assert.ok(!link.atPlace);
  assert.equal(stationsForPlace(place('mount-lafayette')).fallback, null);
});

test('observers are never picks', () => {
  for (const p of allMountainPlaces()) {
    const s = stationsForPlace(p);
    for (const link of [...s.atPlace, s.closestInElevation, s.nearest, ...s.others]) {
      if (!link) continue;
      assert.notEqual(link.station.source, 'OBSERVER', `${p.id}: observer ${link.station.id} is a pick`);
    }
    for (const link of s.observers) assert.equal(link.station.source, 'OBSERVER');
    assert.ok(s.observers.length <= RULES.observerLimit);
  }
});

test('bases and towns get the nearest station only, no elevation pick', () => {
  for (const p of allMountainPlaces().filter((x) => x.isBase)) {
    assert.equal(stationsForPlace(p).closestInElevation, null, p.id);
  }
});

test('a station at the place replaces the two picks', () => {
  const s = stationsForPlace(place('mount-washington'));
  assert.deepEqual(s.atPlace.map((l) => l.station.id).sort(), ['KMWN', 'SUMT']);
  assert.equal(s.closestInElevation, null);
  assert.equal(s.nearest, null);
  for (const link of s.atPlace) assert.ok(link.distanceMi <= RULES.atPlace.miles && Math.abs(link.stationLowerByFt!) <= RULES.atPlace.feet);
});

test('similar elevation gaps break toward the nearer station', () => {
  const lafayette = stationsForPlace(place('mount-lafayette'));
  assert.equal(lafayette.closestInElevation?.station.id, 'CANN');
  assert.ok((lafayette.closestInElevation?.distanceMi ?? 99) < 5);
});

test('the elevation pick looks within 10 mi first, and farther only when nothing close is good enough', () => {
  // Cannon (2.7 mi, about 1,200 ft lower) is good enough, so a closer-in-elevation station 14 mi away does not win.
  assert.equal(stationsForPlace(place('mount-lafayette')).closestInElevation?.station.id, 'CANN');
  // Nothing within 10 mi of Sugarloaf, so it looks out to 15 mi and finds Saddleback summit.
  assert.equal(stationsForPlace(place('sugarloaf-mountain')).closestInElevation?.station.id, 'SDBK-SUMMIT');
  for (const p of allMountainPlaces()) {
    const pick = stationsForPlace(p).closestInElevation;
    if (pick) assert.ok(pick.distanceMi <= RULES.elevationFarMiles, `${p.id}: elevation pick ${pick.distanceMi} mi away`);
  }
});

test('the nearest is the closest station on the map, shown once when it is also the elevation pick', () => {
  const s = stationsForPlace(place('mount-lafayette'));
  assert.equal(s.nearest?.station.id, 'NHFN1');
  const mansfield = stationsForPlace(place('mount-mansfield'));
  assert.equal(mansfield.closestInElevation?.station.id, 'MMNV1');
  assert.equal(mansfield.nearest, null);
});

test('only the picks and observers are read live; the collapsed list is links only', () => {
  const s = stationsForPlace(place('mount-lafayette'));
  const ids = stationIdsToRead(s);
  assert.ok(ids.includes('CANN') && ids.includes('NHFN1'));
  for (const other of s.others) assert.ok(!ids.includes(other.station.id));
});

test('snow-depth-only stations do not steal weather picks', () => {
  const s = stationsForPlace(place('mount-lafayette'));
  assert.equal(s.nearest?.station.id, 'NHFN1');
  assert.ok(s.snowDepthNear.length <= RULES.snowDepthLimit);
  for (const link of s.snowDepthNear) assert.ok(link.station.snowDepthOnly);
});

test('a place with no station within 15 mi has no picks, so the Live tab says so', () => {
  const s = stationsForPlace(place('katahdin'));
  assert.equal(s.atPlace.length, 0);
  assert.equal(s.closestInElevation, null);
  assert.equal(s.nearest, null);
  // Lafayette still has both.
  assert.ok(stationsForPlace(place('mount-lafayette')).closestInElevation);
});

test('NY Mesonet stations fill the gaps at Thacher, Gunks Ridge and Prospect', () => {
  assert.equal(stationsForPlace(place('thacher-park')).nearest?.station.id, 'VOOR');
  assert.equal(stationsForPlace(place('gunks-ridge')).nearest?.station.id, 'HFAL');
  assert.ok(stationsForPlace(place('prospect-mountain')).others.some((link) => link.station.id === 'GFAL'));
});
