import assert from 'node:assert/strict';
import test from 'node:test';
import { webcamPlaybackUrl } from './webcam-playback';

test('preview players request muted autoplay without losing camera or channel identifiers', () => {
  for (const host of ['www.youtube.com', 'camstreamer.com', 'g1.ipcamlive.com']) {
    const src = `https://${host}/embed/live_stream?channel=abc&autoplay=0`;
    const url = new URL(webcamPlaybackUrl(src, false));
    assert.equal(url.searchParams.get('channel'), 'abc');
    assert.deepEqual(url.searchParams.getAll('autoplay'), ['1']);
    assert.equal(url.searchParams.get('mute'), '1');
    if (host !== 'g1.ipcamlive.com') {
      assert.equal(url.searchParams.get('playsinline'), '1');
      assert.equal(url.searchParams.get('controls'), '0');
    } else {
      assert.equal(url.searchParams.get('controls'), null);
    }
    const reduced = new URL(webcamPlaybackUrl(url.href, true));
    assert.equal(reduced.searchParams.get('autoplay'), '0');
    assert.equal(reduced.searchParams.get('controls'), null);
  }
});

test('other providers keep their own player options', () => {
  const src = 'https://example.com/player?key=abc';
  assert.equal(webcamPlaybackUrl(src, false), src);
});
