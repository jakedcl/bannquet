import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PlaceWebcamsGrid } from '@/components/mountain-weather/smart-card/PlaceWebcamsGrid';
import type { PlaceWebcamLive } from '@/lib/mountain-weather/read-place-live';

function row(id: string, webcam: object): PlaceWebcamLive {
  return { webcam: { id, name: id, operator: 'Operator', ...webcam }, media: null, availability: null } as unknown as PlaceWebcamLive;
}

test('link-only cameras are cards with a LINK ONLY tile and always come last', () => {
  const html = renderToStaticMarkup(
    createElement(PlaceWebcamsGrid, {
      webcams: [
        row('cam-link', { presentation: 'link' }),
        row('cam-missing', { presentation: 'embed-image' }),
        row('cam-still', { presentation: 'embed-image', stillUrl: 'https://example.com/a.jpg' }),
      ],
    }),
  );
  const cards = html.split('<li').slice(1);
  assert.equal(cards.length, 3);
  assert.match(cards[0], /cam-still/);
  assert.match(cards[1], /cam-missing/);
  assert.match(cards[1], />CAMERA</);
  assert.match(cards[2], /cam-link/);
  assert.match(cards[2], />LINK ONLY</);
  assert.equal(html.match(/LINK ONLY/g)?.length, 1);
});

test('a playable camera with a still shows the still; one with none keeps its player', () => {
  const html = renderToStaticMarkup(
    createElement(PlaceWebcamsGrid, {
      webcams: [
        row('cam-ipcam', {
          presentation: 'embed-iframe',
          embedUrl: 'https://g1.ipcamlive.com/player/player.php?alias=a',
          stillUrl: 'https://g1.ipcamlive.com/player/snapshot.php?alias=a',
        }),
        row('cam-youtube', { presentation: 'embed-iframe', embedUrl: 'https://www.youtube.com/embed/EKyk-hS9Pd4' }),
        row('cam-player', { presentation: 'embed-iframe', embedUrl: 'https://camstreamer.com/embed/a' }),
      ],
    }),
  );
  const cards = html.split('<li').slice(1);
  assert.match(cards[0], /<img src="https:\/\/g1\.ipcamlive\.com\/player\/snapshot\.php\?alias=a/);
  assert.match(cards[1], /<img src="https:\/\/i\.ytimg\.com\/vi\/EKyk-hS9Pd4\/hqdefault\.jpg/);
  assert.doesNotMatch(cards[2], /<img/);
});
