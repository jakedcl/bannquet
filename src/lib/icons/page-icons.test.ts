import assert from 'node:assert/strict';
import test from 'node:test';
import { COMMUNITY_LINKS, MENU_LINKS, menuAccountLinks, SOURCES_LINK } from '@/lib/sections';
import { iconForHref } from './page-icons';

test('every menu page has an icon', () => {
  const links = [
    ...MENU_LINKS,
    ...COMMUNITY_LINKS,
    SOURCES_LINK,
    ...menuAccountLinks({ handle: 'jake', role: 'admin' }),
  ];
  const missing = links.filter((link) => iconForHref(link.href) == null).map((link) => link.href);
  assert.deepEqual(missing, []);
});

test('no two menu rows share an icon', () => {
  const icons = MENU_LINKS.map((link) => iconForHref(link.href));
  assert.equal(new Set(icons).size, icons.length);
});

test('kind links and profiles get their own icon', () => {
  assert.equal(iconForHref('/weather/stations?kind=cameras'), 'webcam');
  assert.equal(iconForHref('/weather/stations?kind=weather'), 'station');
  assert.equal(iconForHref('/user/jake'), 'profile');
  assert.equal(iconForHref('/nowhere'), null);
});
