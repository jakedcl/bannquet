import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cameraDisplayRank,
  iframeBlockedByFrameAncestors,
  partitionCamerasForList,
  webcamUsesStillInsteadOfIframe,
  youtubeAvailabilityFromPlayability,
  youtubePlayabilityFromHtml,
  youtubeLiveChannelIdFromUrl,
  youtubeVideoIdFromUrl,
} from '@/lib/mountain-weather/webcam-availability';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-registry';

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
  // checkYoutubeEmbed may promote bot-blocked public streams to up when a real thumbnail exists (integration).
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
    { id: 'down', name: 'Delta Down', presentation: 'embed-iframe', previewUrl: 'https://example.com/d.jpg' },
  ];
  const availability = new Map<string, 'up' | 'down' | 'unknown'>([
    ['link', 'up'],
    ['noprev', 'up'],
    ['prev', 'up'],
    ['down', 'down'],
  ]);
  assert.equal(cameraDisplayRank(rows[2]!, 'up'), 0);
  assert.equal(cameraDisplayRank(rows[1]!, 'up'), 1);
  assert.equal(cameraDisplayRank(rows[0]!, 'up'), 2);
  assert.equal(cameraDisplayRank(rows[3]!, 'down'), 3);
  const { primary, unavailable } = partitionCamerasForList(rows, availability);
  assert.deepEqual(
    primary.map((r) => r.id),
    ['prev', 'noprev', 'link'],
  );
  assert.deepEqual(
    unavailable.map((r) => r.id),
    ['down'],
  );
});
