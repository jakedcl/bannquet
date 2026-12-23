import assert from 'node:assert/strict';
import test from 'node:test';
import { syncWebcamPreviewImageUrl, webcamCardStillUrl, youtubeThumbnailCandidates } from '@/lib/mountain-weather/webcam-preview';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-registry';

test('youtubeThumbnailCandidates prefers maxres before hqdefault', () => {
  const urls = youtubeThumbnailCandidates('abc123');
  assert.ok(urls[0]!.includes('maxresdefault'));
  assert.ok(urls.at(-1)!.includes('hqdefault'));
});

test('syncWebcamPreviewImageUrl returns Compass API path for embed-image', () => {
  const cam = {
    id: 'ne511-vt-stowe-108',
    presentation: 'embed-image',
    sourceId: 'compass-cctv:Vermont:VT-108 Stowe',
    embedUrl: null,
    stillUrl: null,
  } as WebcamDef;
  assert.match(syncWebcamPreviewImageUrl(cam)!, /compass-cctv\/snapshot/);
});

test('webcamCardStillUrl shows the YouTube still for a click-to-play camera', () => {
  const cam = { presentation: 'embed-iframe', onDemand: true, embedUrl: 'https://www.youtube.com/embed/jB4Iwn2GJS4', stillUrl: null } as WebcamDef;
  assert.equal(webcamCardStillUrl(cam), 'https://i.ytimg.com/vi/jB4Iwn2GJS4/hqdefault.jpg');
  assert.equal(webcamCardStillUrl({ ...cam, stillUrl: 'https://example.com/still.jpg' }), 'https://example.com/still.jpg');
  const other = { ...cam, embedUrl: 'https://player.example.com/1' };
  assert.equal(webcamCardStillUrl(other), null);
  assert.equal(webcamCardStillUrl(other, 'https://example.com/found.jpg'), 'https://example.com/found.jpg');
});
