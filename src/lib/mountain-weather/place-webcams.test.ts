import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import snapshot from '../../../config/mountain-weather/webcams-for-place.snapshot.json';
import { webcamCatalog } from '@/lib/catalog/load-webcams.server';
import { allMountainPlacesFromFiles } from '@/lib/mountain-weather/places-from-files';
import { dynamicWebcamsForPlace, explicitWebcamsForPlace, mergeWebcamsForPlace, webcamPosition } from '@/lib/mountain-weather/place-webcams';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { webcamsForPlace } from '@/lib/mountain-weather/webcams.server';
import { webcamsFromFiles } from '@/lib/mountain-weather/webcams-from-files';

test('camera pins read catalog station locations, not git station files', () => {
  const source = readFileSync(resolve(import.meta.dirname, 'place-webcams.ts'), 'utf8');
  assert.match(source, /stationLocation/);
  assert.match(source, /webcamCatalog/);
  assert.equal(source.includes('stationLocationFromFiles'), false);
  assert.equal(source.includes('webcamsFromFiles'), false);
  assert.equal(source.includes('loadCatalogItems'), false);
});

test('webcam page paths do not import webcams.json', () => {
  const source = readFileSync(resolve(import.meta.dirname, 'webcam-links.ts'), 'utf8');
  assert.equal(source.includes('webcamsFromFiles'), false);
  assert.equal(source.includes('webcams-from-files'), false);
});

type SnapshotFile = {
  note?: string;
  places: Record<string, string[]>;
};

test('every snapshot webcam stays linked (superset); explicit links are never dropped for the cap', async () => {
  const minimum = (snapshot as SnapshotFile).places;
  for (const [placeId, required] of Object.entries(minimum)) {
    const got = new Set((await webcamsForPlace(placeId)).map((w) => w.id));
    for (const id of required) {
      assert.ok(got.has(id), `${placeId} missing required webcam ${id}`);
    }
  }
  for (const placeId of Object.keys(minimum)) {
    assert.ok(allMountainPlacesFromFiles().some((p) => p.id === placeId), `snapshot place ${placeId}`);
  }
});

test('Mount Washington keeps all explicit webcams when already at the summit cap', async () => {
  const required = (snapshot as SnapshotFile).places['mount-washington'] ?? [];
  const got = (await webcamsForPlace('mount-washington')).map((w) => w.id);
  assert.equal(required.length, 7);
  for (const id of required) assert.ok(got.includes(id));
});

test('mount-adams gains Observatory webcams within 25 km', async () => {
  const adams = allMountainPlacesFromFiles().find((p) => p.id === 'mount-adams');
  assert.ok(adams);
  const dynamic = await dynamicWebcamsForPlace('mount-adams', adams!);
  assert.ok(dynamic.some((w) => w.id === 'mwo-north-view'));
  assert.ok((await webcamsForPlace('mount-adams')).some((w) => w.id === 'mwo-north-view'));
});

test('explicit links are listed before dynamic matches', async () => {
  const whiteface = allMountainPlacesFromFiles().find((p) => p.id === 'whiteface-mountain');
  assert.ok(whiteface);
  const catalog = webcamsFromFiles();
  const explicit = explicitWebcamsForPlace(whiteface!.id, catalog);
  const final = await mergeWebcamsForPlace(whiteface!.id, whiteface!, catalog);
  assert.ok(explicit.length >= 1);
  for (let i = 0; i < explicit.length; i++) {
    assert.equal(final[i]?.id, explicit[i]?.id);
  }
});

test('a camera with no lat/lon of its own uses the catalog station pin', async (t) => {
  if (!process.env.DATABASE_URL && !process.env.DATABASE_URL_UNPOOLED) {
    t.skip('no database');
    return;
  }
  process.env.BANNQUET_CATALOG_DIRECT = '1';
  const catalog = await webcamCatalog();
  const cam = catalog.find((row) => row.id === 'whiteface-summit-timelapse');
  assert.ok(cam);
  assert.equal(cam?.lat, null);
  assert.equal(cam?.lon, null);
  assert.deepEqual(cam?.stationIds, ['WFMS']);
  const station = await stationLocation('WFMS');
  assert.ok(station);
  const pos = await webcamPosition(cam!);
  assert.ok(pos);
  assert.equal(pos?.lat, station?.lat);
  assert.equal(pos?.lon, station?.lon);
});

test('seeded catalog keeps every git camera and the same link-only presentation', async (t) => {
  if (!process.env.DATABASE_URL && !process.env.DATABASE_URL_UNPOOLED) {
    t.skip('no database');
    return;
  }
  process.env.BANNQUET_CATALOG_DIRECT = '1';
  const catalog = await webcamCatalog();
  const files = webcamsFromFiles();
  const catalogById = new Map(catalog.map((row) => [row.id, row]));
  for (const file of files) {
    const row = catalogById.get(file.id);
    assert.ok(row, file.id);
    assert.equal(row?.presentation, file.presentation, file.id);
  }
});