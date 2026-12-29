import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COMMUNITY_LINKS,
  communitySection,
  conditionsSection,
  CONDITIONS_DROPDOWN_LINKS,
  headerActiveHref,
  headerDropdownLinks,
  headerSectionFor,
  headerTopPillId,
  FOOTER_NAV_LINKS,
  HEADER_NAV_LINKS,
  linkOn,
  matchSection,
  MENU_SECTIONS,
  menuAccountLinks,
  pageTrail,
  PEAK_FINDER_LINK,
  settingsHref,
  visibleLinks,
  settingsLinks,
  SNOW_AVALANCHE_LABEL,
  TOP_PILL_NAV,
  WEATHER_EXPLORE_MAP_LABEL,
  WEATHER_RADAR_LABEL,
  WEATHER_SECTION_LABEL,
  WEATHER_STATE_LINKS,
} from './sections';
import { ALERTS_AVALANCHE_HREF, conditionsTabHref } from '@/lib/conditions/hub-paths';
import { WEATHER_INTERACTIVE_MAP_HREF } from '@/lib/maps/map-types';

const nobody = null;

test('a peak crumb is Conditions / Places / name and backs up to the mountains filter', () => {
  const trail = pageTrail('/peaks/adk46_algonquin_peak', '', nobody, 'Algonquin Peak');
  assert.equal(trail.parentHref, conditionsTabHref('places', { type: 'mountains' }));
  assert.deepEqual(trail.crumbs?.map((crumb) => crumb.label), ['Conditions', 'Places', 'Algonquin Peak']);
});

test('a member crumb is Community / Members / handle and backs up to Community', () => {
  const trail = pageTrail('/user/jkiddf', '', nobody);
  assert.equal(trail.parentHref, '/community');
  assert.deepEqual(trail.crumbs?.map((crumb) => crumb.label), ['Community', 'Members', 'jkiddf']);
});

test('every section page has a breadcrumb, including the parent', () => {
  assert.deepEqual(pageTrail('/community', '', nobody).crumbs?.map((crumb) => crumb.label), ['Community']);
  assert.equal(pageTrail('/community', '', nobody).parentHref, '/');
  assert.deepEqual(pageTrail('/posts', '', nobody).crumbs?.map((crumb) => crumb.label), ['Community', 'Posts']);
  assert.equal(pageTrail('/posts', '', nobody).parentHref, '/community');
  assert.deepEqual(pageTrail('/peaks', '', nobody).crumbs?.map((crumb) => crumb.label), ['Conditions', 'Mountains']);
  assert.equal(pageTrail('/peaks', '', nobody).parentHref, '/');
  assert.deepEqual(pageTrail('/members', '', nobody).crumbs?.map((crumb) => crumb.label), ['Community', 'Members']);
  assert.deepEqual(pageTrail('/map', '', nobody).crumbs?.map((crumb) => crumb.label), ['Map']);
  assert.deepEqual(pageTrail('/', '', nobody).crumbs?.map((crumb) => crumb.label), ['Conditions']);
  assert.equal(pageTrail('/places/mount-marcy', '', nobody).parentHref, conditionsTabHref('places'));
  assert.deepEqual(pageTrail('/fishing', '', nobody).crumbs?.map((crumb) => crumb.label), ['Conditions']);
  assert.equal(pageTrail('/fishing', '', nobody).parentHref, '/');
});

test('header and footer link lists reach the main hubs', () => {
  assert.deepEqual(
    HEADER_NAV_LINKS.map((link) => link.href),
    TOP_PILL_NAV.map((link) => link.href),
  );
  assert.deepEqual(HEADER_NAV_LINKS.map((link) => link.label), ['Conditions', 'Map', 'Community']);
  const footerHrefs = FOOTER_NAV_LINKS.map((link) => link.href);
  for (const href of TOP_PILL_NAV.map((link) => link.href).concat([PEAK_FINDER_LINK.href, '/members', '/photos', '/sources'])) {
    assert.ok(footerHrefs.includes(href), href);
  }
});

test('Conditions dropdown export lists hub tabs', () => {
  assert.equal(CONDITIONS_DROPDOWN_LINKS.length, 5);
  assert.equal(headerDropdownLinks('/').length, 5);
  assert.ok(CONDITIONS_DROPDOWN_LINKS.some((link) => link.href.includes('tab=stations')));
});

test('hamburger lists three sections; Conditions carries directory links', () => {
  assert.deepEqual(MENU_SECTIONS.map((section) => section.label), ['Conditions', 'Map', 'Community']);
  assert.equal(MENU_SECTIONS[0]?.links.length, 5);
  assert.equal(MENU_SECTIONS[1]?.links.length, 0);
});

test('headerTopPillId maps routes to the three pills', () => {
  const id = (pathname: string, search = '') => headerTopPillId(pathname, search, nobody);
  assert.equal(id('/'), 'home');
  assert.equal(id('/', '?tab=places'), 'home');
  assert.equal(id('/places/mount-marcy'), 'home');
  assert.equal(id('/posts/abc'), 'community');
  assert.equal(id('/peak-finder'), 'community');
  assert.equal(id('/map'), 'map');
  assert.equal(id('/sources'), null);
});

test('headerSectionFor maps pathnames to header pills', () => {
  const href = (p: string, search = '', a: Parameters<typeof headerSectionFor>[1] = null) =>
    headerSectionFor(p, a, search)?.href ?? null;
  assert.equal(href('/'), '/');
  assert.equal(href('/', '?tab=places'), '/');
  assert.equal(href('/community'), '/community');
  assert.equal(href('/posts/abc'), '/community');
  for (const p of ['/sources', '/sign-in']) assert.equal(href(p), null, p);
});

test('the menu lists hub rows plus directory links under Conditions', () => {
  const hrefs = MENU_SECTIONS.flatMap((section) => [section.href, ...section.links.map((link) => link.href)]);
  assert.ok(hrefs.includes('/'));
  assert.ok(!hrefs.includes('/explore'));
  assert.ok(hrefs.includes(conditionsTabHref('stations')));
  assert.deepEqual(hrefs.filter((href) => href === '/map' || href === '/community'), ['/map', '/community']);
});

test('menu pages are searchable', () => {
  assert.equal(linkOn('/', '', '/'), true);
  assert.equal(linkOn('/', '?tab=stations', conditionsTabHref('stations')), true);
  assert.equal(linkOn('/', '?tab=places', conditionsTabHref('places')), true);
});

test('settings opens the profile, and the owner also gets Admin', () => {
  const member = { handle: 'jkiddf', role: 'member' as const };
  const owner = { handle: 'jake', role: 'admin' as const };
  assert.equal(settingsHref(member), '/user/jkiddf');
  assert.deepEqual(visibleLinks(settingsLinks(owner)).map((link) => link.label), ['Profile', 'Admin']);
});

test('Peak Finder is under Community hub and breadcrumbs', () => {
  const trail = pageTrail('/peak-finder', '', nobody);
  assert.equal(trail.parentHref, '/community');
});

test('weather sub-pages back up to home hub', () => {
  assert.equal(pageTrail('/weather/snow', '', nobody).parentHref, '/');
  const point = pageTrail('/weather/snow/avalanche/mwac', '', nobody, 'Mount Washington');
  assert.equal(point.parentHref, ALERTS_AVALANCHE_HREF);
  assert.deepEqual(point.crumbs?.map((crumb) => crumb.label), ['Conditions', SNOW_AVALANCHE_LABEL, 'Mount Washington']);
});

test('fishing lives under Conditions, outside community', () => {
  assert.equal(communitySection('/fishing'), false);
  assert.equal(conditionsSection('/fishing/freshwater'), true);
  assert.equal(communitySection('/peak-finder'), true);
});

test('state links stay on the Conditions hub page, not in the menu', () => {
  assert.equal(WEATHER_STATE_LINKS.length, 6);
  const menu = MENU_SECTIONS.flatMap((section) => section.links.map((link) => link.href));
  for (const link of WEATHER_STATE_LINKS) assert.equal(menu.includes(link.href), false);
});

test('weather map labels distinguish interactive map from radar hub', () => {
  assert.equal(WEATHER_RADAR_LABEL, 'Radar');
  assert.equal(WEATHER_EXPLORE_MAP_LABEL, 'Weather map');
  assert.notEqual(WEATHER_RADAR_LABEL, WEATHER_EXPLORE_MAP_LABEL);
});

test('headerActiveHref marks the most specific subpage', () => {
  const tabs = CONDITIONS_DROPDOWN_LINKS;
  assert.equal(headerActiveHref('/weather/stations/KMWN', '', tabs), conditionsTabHref('stations'));
  assert.equal(headerActiveHref('/', '?tab=places', tabs), conditionsTabHref('places'));
  assert.equal(headerActiveHref('/', '?tab=stations', tabs), conditionsTabHref('stations'));
  assert.equal(headerActiveHref('/', '', tabs), null);
});

test('Sources is in the footer, not the menu', () => {
  assert.equal(MENU_SECTIONS.some((section) => section.href === '/sources'), false);
  assert.ok(FOOTER_NAV_LINKS.some((link) => link.href === '/sources'));
});

test('Ask is in the footer, not the menu', () => {
  assert.equal(MENU_SECTIONS.some((section) => section.href === '/ask'), false);
  assert.ok(FOOTER_NAV_LINKS.some((link) => link.href === '/ask'));
  assert.equal(pageTrail('/ask', '', nobody).parentHref, '/');
});

test('section link lists include each section home first', () => {
  const community = matchSection('/posts', '', nobody);
  assert.deepEqual(community?.links[0], { href: '/community', label: 'Community' });
  const weather = matchSection('/', '', nobody);
  assert.equal(weather?.label, 'Conditions');
  assert.deepEqual(weather?.links[0], { href: '/', label: 'Conditions' });
});