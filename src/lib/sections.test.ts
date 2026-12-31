import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COMMUNITY_LINKS,
  communitySection,
  conditionsSection,
  CONDITIONS_DROPDOWN_LINKS,
  headerActiveHref,
  headerConditionsTab,
  FOOTER_NAV_LINKS,
  linkOn,
  matchSection,
  MENU_LINKS,
  menuAccountLinks,
  menuActiveHref,
  pageTrail,
  PEAK_FINDER_LINK,
  settingsHref,
  SITE_HUB_LINKS,
  siteHubId,
  visibleLinks,
  settingsLinks,
  SNOW_AVALANCHE_LABEL,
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

test('the footer reaches the main hubs', () => {
  assert.deepEqual(SITE_HUB_LINKS.map((link) => link.label), ['Conditions', 'Map', 'Community']);
  const footerHrefs = FOOTER_NAV_LINKS.map((link) => link.href);
  for (const href of [...SITE_HUB_LINKS.map((link) => link.href), PEAK_FINDER_LINK.href, '/members', '/photos', '/sources']) {
    assert.ok(footerHrefs.includes(href), href);
  }
});

test('Conditions dropdown export lists hub tabs', () => {
  assert.equal(CONDITIONS_DROPDOWN_LINKS.length, 5);
  assert.ok(CONDITIONS_DROPDOWN_LINKS.some((link) => link.href.includes('tab=stations')));
});

test('the menu is one flat list named like the top bar tabs', () => {
  assert.deepEqual(MENU_LINKS.map((link) => link.label), [
    'Home', 'Stations', 'Places', 'Webcams', 'Radar', 'Alerts', 'Map', 'Community',
  ]);
});

test('the menu lights one row for the current page', () => {
  const me = { handle: 'jake', role: 'admin' as const };
  assert.equal(menuActiveHref('/', ''), '/');
  assert.equal(menuActiveHref('/', 'place=mount-marcy'), '/');
  assert.equal(menuActiveHref('/', 'tab=radar'), conditionsTabHref('radar'));
  assert.equal(menuActiveHref('/places/mount-marcy', ''), conditionsTabHref('places'));
  assert.equal(menuActiveHref('/weather/stations/KMWN', ''), conditionsTabHref('stations'));
  assert.equal(menuActiveHref('/map/fishing', ''), '/map');
  assert.equal(menuActiveHref('/posts/abc', ''), '/community');
  assert.equal(menuActiveHref('/user/jake', '', me), null);
  assert.equal(menuActiveHref('/sources', ''), null);
});

test('siteHubId maps routes to the three hubs', () => {
  const me = { handle: 'jake', role: 'admin' as const };
  assert.equal(siteHubId('/'), 'home');
  assert.equal(siteHubId('/places/mount-marcy'), 'home');
  assert.equal(siteHubId('/posts/abc'), 'community');
  assert.equal(siteHubId('/peak-finder'), 'community');
  assert.equal(siteHubId('/user/jake', me), null);
  assert.equal(siteHubId('/map/weather'), 'map');
  for (const path of ['/sources', '/sign-in']) assert.equal(siteHubId(path), null, path);
});

test('the top bar lights the Conditions tab a page belongs to', () => {
  assert.equal(headerConditionsTab('/', 'tab=stations'), 'stations');
  assert.equal(headerConditionsTab('/', 'tab=stations&kind=rivers'), 'stations');
  assert.equal(headerConditionsTab('/weather/stations/KMWN', ''), 'stations');
  assert.equal(headerConditionsTab('/places/mount-marcy', ''), 'places');
  assert.equal(headerConditionsTab('/fishing/01362500', ''), 'places');
  assert.equal(headerConditionsTab('/weather/webcams/abc', ''), 'webcams');
  assert.equal(headerConditionsTab('/weather/radar', ''), 'radar');
  assert.equal(headerConditionsTab('/', 'tab=alerts&category=avalanche'), 'alerts');
  assert.equal(headerConditionsTab('/weather/snow/avalanche/mwac', ''), 'alerts');
  assert.equal(headerConditionsTab('/', ''), null);
  assert.equal(headerConditionsTab('/', 'place=mount-marcy'), null);
  assert.equal(headerConditionsTab('/map', ''), null);
  assert.equal(headerConditionsTab('/community', ''), null);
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
  const menu = MENU_LINKS.map((link) => link.href);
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
  assert.equal(MENU_LINKS.some((link) => link.href === '/sources'), false);
  assert.ok(FOOTER_NAV_LINKS.some((link) => link.href === '/sources'));
});

test('Ask is in the footer, not the menu', () => {
  assert.equal(MENU_LINKS.some((link) => link.href === '/ask'), false);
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