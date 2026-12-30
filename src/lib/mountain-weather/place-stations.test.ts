import assert from 'node:assert/strict';
import test from 'node:test';
import { allMountainPlaces } from './places';
import { RULES, stationIdsToRead, stationsForPlace } from './place-stations';

async function place(id: string) {
  const found = (await allMountainPlaces()).find((p) => p.id === id);
  assert.ok(found, `no place ${id}`);
  return found;
}

test('no place lists a station twice, and none shows a pick farther than 15 mi', async () => {
  for (const p of await allMountainPlaces()) {
    const s = await stationsForPlace(p);
    const shown = [...s.atPlace, s.closestInElevation, s.nearest].filter(Boolean);
    for (const link of shown) if (!link!.atPlace) assert.ok(link!.distanceMi <= RULES.nearestMaxMiles, `${p.id}: pick ${link!.distanceMi} mi away`);
    const fallback = s.fallback ? [s.fallback.closestInElevation, s.fallback.nearest].filter(Boolean).map((l) => l!.station.id) : [];
    const ids = [...shown.map((l) => l!.station.id), ...fallback, ...s.observers.map((l) => l.station.id), ...s.others.map((l) => l.station.id)];
    assert.equal(new Set(ids).size, ids.length, `${p.id} lists a station twice`);
  }
});

test('a place with a station on it also has fallback picks among the others, never the at-place station', async () => {
  const s = await stationsForPlace(await place('whiteface-mountain'));
  assert.deepEqual(s.atPlace.map((l) => l.station.id), ['WFMS']);
  assert.ok(s.fallback?.closestInElevation || s.fallback?.nearest);
  for (const link of [s.fallback?.closestInElevation, s.fallback?.nearest]) if (link) assert.ok(!link.atPlace);
  assert.equal((await stationsForPlace(await place('mount-lafayette'))).fallback, null);
});

test('observers are never picks', async () => {
  for (const p of await allMountainPlaces()) {
    const s = await stationsForPlace(p);
    for (const link of [...s.atPlace, s.closestInElevation, s.nearest, ...s.others]) {
      if (!link) continue;
      assert.notEqual(link.station.source, 'OBSERVER', `${p.id}: observer ${link.station.id} is a pick`);
    }
    for (const link of s.observers) assert.equal(link.station.source, 'OBSERVER');
    assert.ok(s.observers.length <= RULES.observerLimit);
  }
});

test('bases and towns get the nearest station only, no elevation pick', async () => {
  for (const p of (await allMountainPlaces()).filter((x) => x.isBase)) {
    assert.equal((await stationsForPlace(p)).closestInElevation, null, p.id);
  }
});

test('a station at the place replaces the two picks', async () => {
  const s = await stationsForPlace(await place('mount-washington'));
  assert.deepEqual(s.atPlace.map((l) => l.station.id).sort(), ['KMWN', 'SUMT']);
  assert.equal(s.closestInElevation, null);
  assert.equal(s.nearest, null);
  for (const link of s.atPlace) assert.ok(link.distanceMi <= RULES.atPlace.miles && Math.abs(link.stationLowerByFt!) <= RULES.atPlace.feet);
});

test('similar elevation gaps break toward the nearer station', async () => {
  const lafayette = await stationsForPlace(await place('mount-lafayette'));
  assert.equal(lafayette.closestInElevation?.station.id, 'CANN');
  assert.ok((lafayette.closestInElevation?.distanceMi ?? 99) < 5);
});

test('the elevation pick looks within 10 mi first, and farther only when nothing close is good enough', async () => {
  assert.equal((await stationsForPlace(await place('mount-lafayette'))).closestInElevation?.station.id, 'CANN');
  assert.equal((await stationsForPlace(await place('sugarloaf-mountain'))).closestInElevation?.station.id, 'SDBK-SUMMIT');
  for (const p of await allMountainPlaces()) {
    const pick = (await stationsForPlace(p)).closestInElevation;
    if (pick) assert.ok(pick.distanceMi <= RULES.elevationFarMiles, `${p.id}: elevation pick ${pick.distanceMi} mi away`);
  }
});

test('the nearest is the closest station on the map, shown once when it is also the elevation pick', async () => {
  const s = await stationsForPlace(await place('mount-lafayette'));
  assert.equal(s.nearest?.station.id, 'NHFN1');
  const mansfield = await stationsForPlace(await place('mount-mansfield'));
  assert.equal(mansfield.closestInElevation?.station.id, 'MMNV1');
  assert.equal(mansfield.nearest, null);
});

test('every nearby station is read live, including the ones past the two picks', async () => {
  const s = await stationsForPlace(await place('mount-lafayette'));
  const ids = stationIdsToRead(s);
  assert.ok(ids.includes('CANN') && ids.includes('NHFN1'));
  assert.ok(s.others.length > 0);
  for (const other of s.others) assert.ok(ids.includes(other.station.id), other.station.id);
  const washington = await stationsForPlace(await place('mount-washington'));
  const washingtonIds = stationIdsToRead(washington);
  assert.ok(washington.others.some((link) => link.station.id === 'AR53'));
  for (const other of washington.others) assert.ok(washingtonIds.includes(other.station.id), other.station.id);
});

test('snow-depth-only stations do not steal weather picks', async () => {
  const s = await stationsForPlace(await place('mount-lafayette'));
  assert.equal(s.nearest?.station.id, 'NHFN1');
  assert.ok(s.snowDepthNear.length <= RULES.snowDepthLimit);
  for (const link of s.snowDepthNear) assert.ok(link.station.snowDepthOnly);
});

test('a place with no station within 15 mi has no picks, so the Live tab says so', async () => {
  const s = await stationsForPlace(await place('white-cap-mountain'));
  assert.equal(s.atPlace.length, 0);
  assert.equal(s.closestInElevation, null);
  assert.equal(s.nearest, null);
  assert.ok((await stationsForPlace(await place('mount-lafayette'))).closestInElevation);
});

// A new place has to bring a station with it, or be added here on purpose.
const NO_LIVE_STATION = ['hadley-mountain', 'white-cap-mountain'];

test('every other place has at least one live weather station within 15 mi', async () => {
  const without: string[] = [];
  for (const p of await allMountainPlaces()) {
    const s = await stationsForPlace(p);
    if (s.atPlace.length === 0 && !s.closestInElevation && !s.nearest) without.push(p.id);
  }
  assert.deepEqual(without.sort(), NO_LIVE_STATION);
});

test('NY Mesonet stations fill the gaps at Thacher, Gunks Ridge and Prospect', async () => {
  assert.equal((await stationsForPlace(await place('thacher-park'))).nearest?.station.id, 'VOOR');
  assert.equal((await stationsForPlace(await place('gunks-ridge'))).nearest?.station.id, 'HFAL');
  assert.ok((await stationsForPlace(await place('prospect-mountain'))).others.some((link) => link.station.id === 'GFAL'));
});