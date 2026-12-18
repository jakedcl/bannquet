import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CameraThumbPlaceholder } from './CameraThumbStill';

test('unembeddable cameras have an explicit LINK ONLY tile at both sizes', () => {
  for (const large of [false, true]) {
    const html = renderToStaticMarkup(createElement(CameraThumbPlaceholder, { linkOnly: true, large }));
    assert.match(html, />LINK ONLY</);
  }
});

test('missing stills alone are not classified as link only', () => {
  const html = renderToStaticMarkup(createElement(CameraThumbPlaceholder, {}));
  assert.match(html, />CAMERA</);
  assert.doesNotMatch(html, /LINK ONLY/);
});
