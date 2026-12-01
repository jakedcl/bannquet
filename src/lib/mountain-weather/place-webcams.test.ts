import assert from 'node:assert/strict';
import test from 'node:test';
import snapshot from '../../../config/mountain-weather/webcams-for-place.snapshot.json';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { dynamicWebcamsForPlace, explicitWebcamsForPlace, mergeWebcamsForPlace } from '@/lib/mountain-weather/place-webcams';
import { webcams, webcamsForPlace } from '@/lib/mountain-weather/webcams';

type SnapshotFile = { places: Record<string, string[]> };

test('webcamsForPlace matches the launch snapshot for every place with webcams', () => {
  const expected = (snapshot as SnapshotFile).places;
  for (const place of allMountainPlaces()) {
    const got = webcamsForPlace(place.id).map((w) => w.id);
    const want = expected[place.id] ?? [];
    assert.deepEqual(got, want, place.id);
  }
  for (const placeId of Object.keys(expected)) {
    assert.ok(allMountainPlaces().some((p) => p.id === placeId), `snapshot place ${placeId}`);
  }
});

test('places with no snapshot entry show no webcams', () => {
  const expected = (snapshot as SnapshotFile).places;
  for (const place of allMountainPlaces()) {
    if (expected[place.id]) continue;
    assert.deepEqual(webcamsForPlace(place.id).map((w) => w.id), [], place.id);
  }
});

test('dynamic matching would have added Mount Washington cams to Mount Adams without exclusions', () => {
  const adams = allMountainPlaces().find((p) => p.id === 'mount-adams');
  assert.ok(adams);
  const pool = webcams().map((w) =>
    w.excludePlaceIds.includes('mount-adams')
      ? { ...w, excludePlaceIds: w.excludePlaceIds.filter((id) => id !== 'mount-adams') }
      : w,
  ).map((w) =>
    w.placeIds.includes('mount-washington') ? { ...w, placeIds: w.placeIds.filter((id) => id !== 'mount-washington') } : w,
  );
  const withoutExclusions = dynamicWebcamsForPlace('mount-adams', adams!, pool);
  assert.ok(withoutExclusions.some((w) => w.id === 'mwo-north-view'));
  assert.equal(dynamicWebcamsForPlace('mount-adams', adams!).length, 0);
});

test('explicit links are listed before dynamic matches', () => {
  const whiteface = allMountainPlaces().find((p) => p.id === 'whiteface-mountain');
  assert.ok(whiteface);
  const { explicit, dynamic, final } = {
    explicit: explicitWebcamsForPlace(whiteface!.id),
    dynamic: dynamicWebcamsForPlace(whiteface!.id, whiteface!),
    final: mergeWebcamsForPlace(whiteface!.id, whiteface!),
  };
  assert.ok(explicit.length >= 1);
  assert.equal(dynamic.length, 0);
  assert.deepEqual(
    final.map((w) => w.id),
    explicit.map((w) => w.id),
  );
});