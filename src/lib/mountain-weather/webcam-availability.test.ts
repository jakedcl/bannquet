import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import {
  cameraDisplayRank,
  iframeBlockedByFrameAncestors,
  paccsaStillFromHtml,
  partitionCamerasForList,
  stillAvailabilityFromMedia,
  webcamUsesStillInsteadOfIframe,
  youtubeAvailabilityFromPlayability,
  youtubePlayabilityFromHtml,
  youtubeLiveChannelIdFromUrl,
  youtubeLiveVideoIdFromStreamsHtml,
  youtubeStateFromOembedStatus,
  youtubeVideoIdFromUrl,
} from '@/lib/mountain-weather/webcam-availability';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-registry';

test('availability checks read catalog_webcams, not webcams.json', () => {
  const helpers = readFileSync(resolve(import.meta.dirname, 'webcam-availability.ts'), 'utf8');
  const source = readFileSync(resolve(import.meta.dirname, 'webcam-availability.server.ts'), 'utf8');
  assert.match(source, /webcamCatalog/);
  assert.equal(source.includes('webcamsFromFiles'), false);
  assert.equal(source.includes('webcams-from-files'), false);
  assert.equal(source.includes('loadCatalogItems'), false);
  assert.equal(helpers.includes('webcamsFromFiles'), false);
  assert.equal(helpers.includes('load-webcams.server'), false);
});

test('youtubeVideoIdFromUrl parses embed and watch URLs', () => {
  assert.equal(youtubeVideoIdFromUrl('https://www.youtube.com/embed/Al8DjPO4gbU'), 'Al8DjPO4gbU');
  assert.equal(youtubeVideoIdFromUrl('https://www.youtube.com/watch?v=hSMkDRS10dQ'), 'hSMkDRS10dQ');
  assert.equal(youtubeVideoIdFromUrl('https://youtu.be/abc123'), 'abc123');
  assert.equal(
    youtubeVideoIdFromUrl('https://www.youtube.com/embed/live_stream?channel=UCVMsc49pej_Xcnp3N-99XHA'),
    null,
  );
  assert.equal(
    youtubeLiveChannelIdFromUrl('https://www.youtube.com/embed/live_stream?channel=UCVMsc49pej_Xcnp3N-99XHA'),
    'UCVMsc49pej_Xcnp3N-99XHA',
  );
  assert.equal(youtubeLiveChannelIdFromUrl('https://www.youtube.com/embed/Al8DjPO4gbU'), null);
});

test('youtubePlayabilityFromHtml extracts status', () => {
  const html = `prefix "playabilityStatus":{"status":"UNPLAYABLE","reason":"This live stream recording is not available."} suffix`;
  assert.deepEqual(youtubePlayabilityFromHtml(html), {
    status: 'UNPLAYABLE',
    reason: 'This live stream recording is not available.',
  });
});

test('youtubeAvailabilityFromPlayability maps private and bot blocks', () => {
  assert.equal(
    youtubeAvailabilityFromPlayability({ status: 'LOGIN_REQUIRED', reason: 'Private video. Please sign in' }),
    'down',
  );
  assert.equal(
    youtubeAvailabilityFromPlayability({ status: 'LOGIN_REQUIRED', reason: 'Sign in to confirm you’re not a bot' }),
    'unknown',
  );
  assert.equal(
    youtubeAvailabilityFromPlayability({ status: 'UNPLAYABLE', reason: 'This live stream recording is not available.' }),
    'down',
  );
  assert.equal(youtubeAvailabilityFromPlayability({ status: 'OK', reason: '' }), 'up');
});

test('iframeBlockedByFrameAncestors detects ipcamlive MWO-only policy', () => {
  const csp =
    'frame-ancestors www.mountwashington.org mountwashington.org xmountwashington.appspot.com';
  assert.equal(iframeBlockedByFrameAncestors(csp, 'bannquet.com'), true);
  assert.equal(iframeBlockedByFrameAncestors(csp, 'mountwashington.org'), false);
  assert.equal(iframeBlockedByFrameAncestors(null), false);
});

test('webcamUsesStillInsteadOfIframe when availability notes still-fallback', () => {
  const webcam = {
    presentation: 'embed-iframe',
    stillUrl: 'https://example.com/snap.jpg',
    embedUrl: 'https://g1.ipcamlive.com/player/player.php?alias=x',
  } as WebcamDef;
  assert.equal(
    webcamUsesStillInsteadOfIframe(webcam, {
      state: 'up',
      reason: 'iframe-frame-ancestors;still-fallback',
      checkedAt: new Date().toISOString(),
    }),
    true,
  );
  assert.equal(
    webcamUsesStillInsteadOfIframe(webcam, {
      state: 'down',
      reason: 'frame-ancestors',
      checkedAt: new Date().toISOString(),
    }),
    false,
  );
});

test('partitionCamerasForList keeps unknown in primary and sorts up first', () => {
  const rows = [
    { id: 'b', name: 'Bravo' },
    { id: 'a', name: 'Alpha' },
    { id: 'c', name: 'Castle' },
  ];
  const availability = new Map<string, 'up' | 'down' | 'unknown'>([
    ['a', 'unknown'],
    ['b', 'up'],
    ['c', 'down'],
  ]);
  const { primary, unavailable } = partitionCamerasForList(rows, availability);
  assert.deepEqual(
    primary.map((r) => r.id),
    ['b', 'a'],
  );
  assert.deepEqual(
    unavailable.map((r) => r.id),
    ['c'],
  );
});
test('partitionCamerasForList ranks preview, embed without preview, link-only, then unavailable', () => {
  const rows = [
    { id: 'link', name: 'Alpha Link', presentation: 'link', previewUrl: null },
    { id: 'noprev', name: 'Bravo Embed', presentation: 'embed-iframe', previewUrl: null },
    { id: 'prev', name: 'Charlie Preview', presentation: 'embed-iframe', previewUrl: 'https://example.com/p.jpg' },
    { id: 'linkpic', name: 'Echo Link Still', presentation: 'link', previewUrl: 'https://example.com/s.jpg' },
    { id: 'down', name: 'Delta Down', presentation: 'embed-iframe', previewUrl: 'https://example.com/d.jpg' },
  ];
  const availability = new Map<string, 'up' | 'down' | 'unknown'>([
    ['link', 'up'],
    ['noprev', 'up'],
    ['prev', 'up'],
    ['linkpic', 'up'],
    ['down', 'down'],
  ]);
  assert.equal(cameraDisplayRank(rows[2]!, 'up'), 0);
  assert.equal(cameraDisplayRank(rows[3]!, 'up'), 0);
  assert.equal(cameraDisplayRank({ presentation: 'link', stillUrl: 'https://example.com/still.jpg' }, 'up'), 0);
  assert.equal(cameraDisplayRank(rows[1]!, 'up'), 1);
  assert.equal(cameraDisplayRank(rows[0]!, 'up'), 2);
  assert.equal(cameraDisplayRank(rows[4]!, 'down'), 3);
  const { primary, unavailable } = partitionCamerasForList(rows, availability);
  assert.deepEqual(
    primary.map((r) => r.id),
    ['prev', 'linkpic', 'noprev', 'link'],
  );
  assert.deepEqual(
    unavailable.map((r) => r.id),
    ['down'],
  );
});

test('stillAvailabilityFromMedia hides a camera only when its source says it is off', () => {
  const failed = (error: string) => stillAvailabilityFromMedia({ status: 'error', data: null, error });
  assert.equal(stillAvailabilityFromMedia({ status: 'ok', data: { imageUrl: 'https://example.com/a.jpg' } }), 'up');
  assert.equal(failed('No recent camera images in the list'), 'down');
  assert.equal(failed('Camera not in Compass snapshot feed (VT-108 Stowe)'), 'down');
  assert.equal(failed('Mesonet camera image HEAD HTTP 404'), 'down');
  assert.equal(failed('The operation was aborted due to timeout'), 'unknown');
  assert.equal(failed('fetch failed'), 'unknown');
  assert.equal(failed('Mesonet camera list HTTP 503'), 'unknown');
  assert.equal(failed('Mesonet camera list HTTP 429'), 'unknown');
});

test('youtubeLiveVideoIdFromStreamsHtml finds only a running stream', () => {
  const live = '"badgeStyle":"THUMBNAIL_OVERLAY_BADGE_STYLE_LIVE","animationActivationTargetId":"5GXgBTTPq-U"';
  assert.equal(youtubeLiveVideoIdFromStreamsHtml(`"videoId":"7OCzY9F9ts8" ${live}`), '5GXgBTTPq-U');
  assert.equal(youtubeLiveVideoIdFromStreamsHtml('"videoId":"7OCzY9F9ts8"'), null);
});

test('youtubeStateFromOembedStatus separates private videos from failed checks', () => {
  assert.equal(youtubeStateFromOembedStatus(200), 'up');
  assert.equal(youtubeStateFromOembedStatus(403), 'down');
  assert.equal(youtubeStateFromOembedStatus(429), 'unknown');
  assert.equal(youtubeStateFromOembedStatus(null), 'unknown');
});

test('paccsaStillFromHtml reads the latest hourly picture', () => {
  assert.equal(
    paccsaStillFromHtml('<img src="/sites/default/files/webcamlr/image-2026-1223-160002.jpg" />'),
    'https://www.paccsa.org/sites/default/files/webcamlr/image-2026-1223-160002.jpg',
  );
  assert.equal(paccsaStillFromHtml('<p>No picture</p>'), null);
});
