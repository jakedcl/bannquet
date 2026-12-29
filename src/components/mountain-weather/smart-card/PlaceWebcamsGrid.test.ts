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
