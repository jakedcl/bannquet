import assert from 'node:assert/strict';
import test from 'node:test';
import {
  placeHeroMountainHref,
  shouldDismissPlacePicker,
} from './HomePlaceSelector';

test('outside dismiss ignores clicks inside the picker root', () => {
  const row = { tag: 'link' };
  const root = { contains: (node: unknown) => node === row };
  assert.equal(shouldDismissPlacePicker(root, row), false);
});

test('outside dismiss closes on clicks outside the picker root', () => {
  const outside = { tag: 'strip' };
  const root = { contains: () => false };
  assert.equal(shouldDismissPlacePicker(root, outside), true);
});

test('placeHeroMountainHref builds home and place links with tab', () => {
  assert.equal(placeHeroMountainHref('mount-marcy', 'home', 'now'), '/?place=mount-marcy&tab=now');
  assert.equal(placeHeroMountainHref('mount-marcy', 'place', 'forecast'), '/places/mount-marcy');
  assert.equal(placeHeroMountainHref('mount-marcy', 'place', 'snow'), '/places/mount-marcy?tab=snow');
});