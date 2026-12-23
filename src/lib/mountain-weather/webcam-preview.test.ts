import assert from 'node:assert/strict';
import test from 'node:test';
import { splitWebcamsByPicture, syncWebcamPreviewImageUrl, webcamCardStillUrl, youtubeThumbnailCandidates } from '@/lib/mountain-weather/webcam-preview';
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

test('splitWebcamsByPicture lists cameras with nothing to show as links', () => {
  const row = (id: string, webcam: Partial<WebcamDef>, media: { status: string; data: object | null } | null = null) => ({
    webcam: { id, presentation: 'link', embedUrl: null, stillUrl: null, ...webcam } as WebcamDef,
    media,
    availability: null,
  });
  const { cards, links } = splitWebcamsByPicture([
    row('mesonet', { presentation: 'embed-image' }, { status: 'ok', data: { imageUrl: 'https://example.com/a.jpg' } }),
    row('link-only', {}),
    row('player', { presentation: 'embed-iframe', embedUrl: 'https://player.example.com/1' }),
    row('failed', { presentation: 'embed-image' }, { status: 'error', data: null }),
    row('link-with-still', { stillUrl: 'https://example.com/b.jpg' }),
  ]);
  assert.deepEqual(cards.map((r) => r.webcam.id), ['mesonet', 'player', 'link-with-still']);
  assert.deepEqual(links.map((r) => r.webcam.id), ['link-only', 'failed']);
});
