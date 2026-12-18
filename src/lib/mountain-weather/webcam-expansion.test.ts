import assert from 'node:assert/strict';
import test from 'node:test';
import sourceLinks from '../../../config/mountain-weather/webcam-source-links.json';
import { webcamsFromFiles } from '@/lib/mountain-weather/webcams-from-files';
import { webcamPosition } from '@/lib/mountain-weather/place-webcams';
import { webcamStillImageUrl } from '@/lib/mountain-weather/webcams';
import { findMountainPlaceCatalogEntry } from '@/lib/mountain-weather/places';

test('new individual camera records are distinct and retain their original source', async () => {
  const all = webcamsFromFiles();
  const additions = all.filter((cam) => cam.id.startsWith('ne-webcam-'));
  assert.ok(additions.length >= 140);
  const endpoints = new Set<string>();
  for (const cam of all) {
    if (!cam.embedUrl) continue;
    assert.ok(!endpoints.has(cam.embedUrl), 'duplicate endpoint: ' + cam.id);
    endpoints.add(cam.embedUrl);
  }
  for (const cam of additions) {
    assert.match(cam.viewUrl, /^https:\/\//);
    assert.equal(cam.dynamic, false);
    assert.deepEqual(cam.stationIds, []);
    for (const place of cam.placeIds) assert.ok(await findMountainPlaceCatalogEntry(place), place);
    if (cam.catalogOnly) assert.deepEqual(cam.placeIds, []);
    if (cam.presentation === 'embed-iframe') {
      assert.ok(cam.onDemand, cam.id);
      assert.match(cam.embedUrl ?? '', /^https:\/\//);
    }
    if (cam.presentation === 'embed-image') {
      assert.equal(await webcamStillImageUrl(cam), cam.embedUrl);
      assert.ok(cam.stillUrl);
    }
  }
});

test('catalog-only cameras are never assigned a made-up map pin', async () => {
  const additions = webcamsFromFiles().filter((cam) => cam.id.startsWith('ne-webcam-'));
  const pinned: typeof additions = [];
  for (const cam of additions) {
    if ((await webcamPosition(cam)) !== null) pinned.push(cam);
  }
  assert.equal(pinned.length, 8);
  for (const cam of pinned) {
    assert.ok(cam.id.startsWith('ne-webcam-northernchateau-'));
    assert.ok(cam.lat! > 43 && cam.lat! < 44 && cam.lon! > -76 && cam.lon! < -75);
  }
});

test('supplemental source links are unique HTTPS directories covering all requested states', () => {
  const urls = sourceLinks.sources.map((source) => source.url);
  assert.equal(new Set(urls).size, urls.length);
  for (const url of urls) assert.match(url, /^https:\/\//);
  for (const state of ['NY', 'NJ', 'PA', 'VT', 'MA', 'NH', 'ME']) {
    assert.ok(sourceLinks.sources.some((source) => source.state === state), state);
  }
});
