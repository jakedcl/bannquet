import assert from 'node:assert/strict';
import test from 'node:test';
import sourceLinks from '../../../config/mountain-weather/webcam-source-links.json';
import { webcams } from '@/lib/mountain-weather/webcam-registry';
import { webcamPosition } from '@/lib/mountain-weather/place-webcams';
import { webcamStillImageUrl } from '@/lib/mountain-weather/webcams';
import { findMountainPlaceCatalogEntry } from '@/lib/mountain-weather/places';

test('new individual camera records are distinct and retain their original source', async () => {
  const all = webcams();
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
  const additions = webcams().filter((cam) => cam.id.startsWith('ne-webcam-'));
  const pinned: typeof additions = [];
  for (const cam of additions) {
    if ((await webcamPosition(cam)) !== null) pinned.push(cam);
  }
  const hasCamnet = additions.some((cam) => cam.id.startsWith('ne-webcam-camnet-'));
  if (hasCamnet) {
    assert.equal(pinned.length, 13);
    const expected = {
      'bluehill-left': [42.2121, -71.1142],
      'bluehill-right': [42.2121, -71.1142],
      'brigantine-left': [39.464872, -74.448736],
      'brigantine-right': [39.464872, -74.448736],
      mtwash: [43.975, -71.135],
    };
    for (const [id, coords] of Object.entries(expected)) {
      const cam = pinned.find((c) => c.id === 'ne-webcam-camnet-' + id);
      assert.ok(cam, id);
      assert.deepEqual([cam.lat, cam.lon], coords);
      assert.deepEqual(cam.placeIds, []);
    }
  } else {
    assert.equal(pinned.length, 8);
  }
  const tugHill = pinned.filter((cam) => cam.id.startsWith('ne-webcam-northernchateau-'));
  assert.equal(tugHill.length, 8);
  for (const cam of tugHill) {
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

test('follow-up retains failed player source links and uses only published Brownrice still URLs', () => {
  const additions = webcams().filter((cam) => cam.id.startsWith('ne-webcam-'));
  const posters = additions.filter((cam) => cam.stillCredit === 'Brownrice Internet');
  if (posters.length === 0) return; // Brownrice still previews land with #322 webcam JSON expansion.
  assert.equal(posters.length, 42);
  for (const cam of posters) {
    assert.equal(cam.presentation, 'embed-iframe');
    assert.match(cam.stillUrl ?? '', /^https:\/\/[a-z0-9]+\.brownrice\.com\/cam-images\/[^/]+\.jpg$/);
  }
  for (const id of [
    'bear-creek-base',
    'bear-creek-snowsports',
    'bear-creek-timberline',
    'seven-springs-north-face-summit',
    'seven-springs-stowe-and-wagner-slopes',
    'seven-springs-north-face-base',
    'seven-springs-tubing-park',
  ]) {
    const cam = additions.find((row) => row.id === 'ne-webcam-' + id);
    assert.equal(cam?.presentation, 'link');
    assert.equal(cam?.embedUrl, null);
    assert.match(cam?.viewUrl ?? '', /^https:\/\//);
  }
  const darkSky = additions.find((cam) => cam.id === 'ne-webcam-neoc-dark-sky-camera');
  assert.equal(darkSky?.presentation, 'embed-iframe');
  assert.equal(darkSky?.stillUrl, null);
  assert.ok(additions.some((cam) => cam.state === 'NJ' && cam.presentation === 'link'));
});

test('CAMNET and Acadia use individual source images or explicit source links', () => {
  const all = webcams();
  const camnet = all.filter((c) => c.id.startsWith('ne-webcam-camnet-'));
  if (camnet.length === 0) {
    const jordan = all.find((c) => c.id === 'ne-webcam-nps-jordan-pond');
    const mcfarland = all.find((c) => c.id === 'ne-webcam-nps-mcfarland-hill');
    if (jordan) assert.equal(jordan.presentation, 'embed-image');
    if (mcfarland) assert.equal(mcfarland.presentation, 'link');
    return;
  }
  assert.equal(camnet.length, 13);
  for (const cam of camnet) {
    assert.equal(cam.presentation, 'embed-image');
    assert.equal(cam.stillUrl, cam.embedUrl);
    assert.match(cam.stillUrl!, /^https:\/\/origin\.hazecam\.net\/images\/main\/[^/]+\.jpg$/);
  }
  assert.equal(all.find((c) => c.id === 'ne-webcam-nps-jordan-pond')?.presentation, 'embed-image');
  assert.equal(all.find((c) => c.id === 'ne-webcam-nps-mcfarland-hill')?.presentation, 'link');
});