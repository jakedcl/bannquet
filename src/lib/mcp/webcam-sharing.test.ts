import assert from 'node:assert/strict';
import test from 'node:test';
import { webcamShareView } from '@/lib/mcp/webcam-sharing';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';

function cam(partial: Partial<WebcamDef>): WebcamDef {
  return {
    id: 'cam',
    name: 'Cam',
    operator: 'Op',
    hostCredit: null,
    terms: 'reuse-ok',
    termsNote: 'secret note',
    presentation: 'embed-image',
    viewUrl: 'https://example.com/view',
    embedUrl: 'https://example.com/embed',
    stillUrl: 'https://example.com/still.jpg',
    stillCredit: null,
    sourceId: null,
    kind: 'measured',
    state: 'NY',
    elevationFt: null,
    about: '',
    lat: 44,
    lon: -74,
    placeIds: [],
    excludePlaceIds: [],
    dynamic: true,
    stationIds: [],
    ...partial,
  };
}

test('webcam terms table: stills only for reuse-ok cameras that are not link-only', () => {
  const reuse = webcamShareView(cam({ terms: 'reuse-ok', presentation: 'embed-image' }));
  assert.equal(reuse.view, 'still');
  assert.equal(reuse.stillUrl, 'https://example.com/still.jpg');

  for (const terms of ['ask-first', 'link-only', 'non-commercial', 'key-needed'] as const) {
    const shared = webcamShareView(cam({ terms, presentation: 'embed-image' }));
    assert.equal(shared.view, 'link');
    assert.equal(shared.stillUrl, undefined);
  }

  const presentationLink = webcamShareView(cam({ terms: 'reuse-ok', presentation: 'link' }));
  assert.equal(presentationLink.view, 'link');
  assert.equal(presentationLink.stillUrl, undefined);

  const linkOnlyWithStill = webcamShareView(
    cam({
      terms: 'link-only',
      presentation: 'link',
      stillUrl: 'https://example.com/twitch.jpg',
      embedUrl: 'https://example.com/embed',
    }),
  );
  assert.equal(linkOnlyWithStill.view, 'link');
  assert.equal(linkOnlyWithStill.stillUrl, undefined);
});
