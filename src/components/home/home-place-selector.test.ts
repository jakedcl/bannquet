import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HOME_PLACE_HERO_PICKER_OPEN_CLASS,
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

test('hero picker open class matches page hero stylesheet hook', () => {
  assert.equal(HOME_PLACE_HERO_PICKER_OPEN_CLASS, 'page-hero--place-picker-open');
});