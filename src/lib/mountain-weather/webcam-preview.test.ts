import assert from 'node:assert/strict';
import test from 'node:test';
import { syncWebcamPreviewImageUrl, youtubeThumbnailCandidates } from '@/lib/mountain-weather/webcam-preview';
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