import assert from 'node:assert/strict';
import test from 'node:test';
import snapshot from '../../../config/mountain-weather/webcams-for-place.snapshot.json';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { dynamicWebcamsForPlace, explicitWebcamsForPlace, mergeWebcamsForPlace } from '@/lib/mountain-weather/place-webcams';
import { webcams, webcamsForPlace } from '@/lib/mountain-weather/webcams';

type SnapshotFile = {
  note?: string;
  places: Record<string, string[]>;
};

test('every snapshot webcam stays linked (superset); explicit links are never dropped for the cap', () => {
  const minimum = (snapshot as SnapshotFile).places;
  for (const [placeId, required] of Object.entries(minimum)) {
    const got = new Set(webcamsForPlace(placeId).map((w) => w.id));
    for (const id of required) {
      assert.ok(got.has(id), `${placeId} missing required webcam ${id}`);
    }
  }
  for (const placeId of Object.keys(minimum)) {
    assert.ok(allMountainPlaces().some((p) => p.id === placeId), `snapshot place ${placeId}`);
  }
});

test('Mount Washington keeps all explicit webcams when already at the summit cap', () => {
  const required = (snapshot as SnapshotFile).places['mount-washington'] ?? [];
  const got = webcamsForPlace('mount-washington').map((w) => w.id);
  assert.equal(required.length, 8);
  for (const id of required) assert.ok(got.includes(id));
});

test('mount-adams gains Observatory webcams within 10 km', () => {
  const adams = allMountainPlaces().find((p) => p.id === 'mount-adams');
  assert.ok(adams);
  const dynamic = dynamicWebcamsForPlace('mount-adams', adams!);
  assert.ok(dynamic.some((w) => w.id === 'mwo-north-view'));
  assert.ok(webcamsForPlace('mount-adams').some((w) => w.id === 'mwo-north-view'));
});

test('explicit links are listed before dynamic matches', () => {
  const whiteface = allMountainPlaces().find((p) => p.id === 'whiteface-mountain');
  assert.ok(whiteface);
  const explicit = explicitWebcamsForPlace(whiteface!.id);
  const final = mergeWebcamsForPlace(whiteface!.id, whiteface!);
  assert.ok(explicit.length >= 1);
  for (let i = 0; i < explicit.length; i++) {
    assert.equal(final[i]?.id, explicit[i]?.id);
  }
});