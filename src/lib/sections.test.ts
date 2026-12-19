import assert from 'node:assert/strict';
import test from 'node:test';
import {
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
  menuAccordionLinks,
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
import { WEATHER_INTERACTIVE_MAP_HREF } from '@/lib/maps/map-types';

const nobody = null;

test('a peak crumb is Conditions / Places / name and backs up to the mountains filter', () => {
  const trail = pageTrail('/peaks/adk46_algonquin_peak', '', nobody, 'Algonquin Peak');
  assert.equal(trail.parentHref, '/weather?tab=places&type=mountains');
  assert.deepEqual(trail.crumbs?.map((crumb) => crumb.label), ['Conditions', 'Places', 'Algonquin Peak']);
});

test('a member crumb is Community / Members / handle and backs up to Community', () => {
  const trail = pageTrail('/user/jkiddf', '', nobody);
  assert.equal(trail.parentHref, '/community');
  assert.deepEqual(trail.crumbs?.map((crumb) => crumb.label), ['Community', 'Members', 'jkiddf']);
});

test('a profile list adds the section and backs up to the profile', () => {
  const trail = pageTrail('/user/jkiddf/pins', '', nobody);
  assert.equal(trail.parentHref, '/user/jkiddf');
  assert.deepEqual(trail.crumbs?.map((crumb) => crumb.label), ['Community', 'Members', 'jkiddf', 'Pins']);
  const peaksTab = pageTrail('/user/jkiddf/peaks', '', nobody);
  assert.equal(peaksTab.parentHref, '/user/jkiddf');
  assert.deepEqual(peaksTab.crumbs?.map((crumb) => crumb.label), ['Community', 'Members', 'jkiddf', 'Peaks']);
});

test('every section page has a breadcrumb, including the parent', () => {
  assert.deepEqual(pageTrail('/community', '', nobody).crumbs?.map((crumb) => crumb.label), ['Community']);
  assert.equal(pageTrail('/community', '', nobody).parentHref, '/');
  assert.deepEqual(pageTrail('/posts', '', nobody).crumbs?.map((crumb) => crumb.label), ['Community', 'Posts']);
  assert.equal(pageTrail('/posts', '', nobody).parentHref, '/community');
  assert.deepEqual(pageTrail('/peaks', '', nobody).crumbs?.map((crumb) => crumb.label), ['Conditions', 'Mountains']);
  assert.equal(pageTrail('/peaks', '', nobody).parentHref, '/weather');
  assert.deepEqual(pageTrail('/members', '', nobody).crumbs?.map((crumb) => crumb.label), ['Community', 'Members']);
  assert.deepEqual(pageTrail('/map', '', nobody).crumbs?.map((crumb) => crumb.label), ['Map']);
  assert.deepEqual(pageTrail('/map/community', '', nobody).crumbs?.map((crumb) => crumb.label), [
    'Map',
    'Community',
  ]);
  assert.equal(pageTrail('/map/community', '', nobody).parentHref, '/map');
  assert.deepEqual(pageTrail('/upload', '', nobody).crumbs?.map((crumb) => crumb.label), ['Upload']);
  assert.deepEqual(pageTrail('/weather', '', nobody).crumbs?.map((crumb) => crumb.label), ['Conditions']);
  assert.equal(pageTrail('/weather', '', nobody).parentHref, '/');
  assert.deepEqual(
    pageTrail('/places/mount-marcy', '', nobody, 'Mount Marcy').crumbs?.map((crumb) => crumb.label),
    ['Conditions', 'Places', 'Mount Marcy'],
  );
  assert.equal(pageTrail('/places/mount-marcy', '', nobody).parentHref, '/weather?tab=places');
  assert.deepEqual(pageTrail('/fishing', '', nobody).crumbs?.map((crumb) => crumb.label), ['Conditions']);
  assert.equal(pageTrail('/fishing', '', nobody).parentHref, '/weather');
  assert.equal(pageTrail('/', '', nobody).crumbs, null);
});

test('member pages stay in Community, except your own profile', () => {
  const jake = { handle: 'jake', role: 'admin' as const };
  assert.equal(communitySection('/user/jkiddf', jake), true);
  assert.equal(communitySection('/user/jake', jake), false);
  assert.equal(communitySection('/user/jake/pins', jake), false);
  assert.equal(communitySection('/peaks/adk46_algonquin_peak', null), false);
  assert.equal(conditionsSection('/peaks/adk46_algonquin_peak'), true);
  assert.equal(linkOn('/user/jkiddf', '', '/members'), true);
  assert.equal(linkOn('/peaks', '?state=ny', '/peaks?state=ny'), true);
  assert.equal(linkOn('/peaks', '?state=vt', '/peaks?state=ny'), false);
});

test('settings opens the profile, and the owner also gets Admin', () => {
  const member = { handle: 'jkiddf', role: 'member' as const };
  const owner = { handle: 'jake', role: 'admin' as const };
  assert.equal(settingsHref(member), '/user/jkiddf');
  assert.deepEqual(visibleLinks(settingsLinks(member)).map((link) => link.label), ['Profile']);
  assert.deepEqual(visibleLinks(settingsLinks(owner)).map((link) => link.label), ['Profile', 'Admin']);
  assert.equal(matchSection('/user/jake', '', owner), null);
  assert.equal(matchSection('/user/jkiddf', '', owner)?.id, 'community');
  assert.equal(matchSection('/community', '', owner)?.landing, false);
  assert.equal(matchSection('/account', '', owner), null);
  assert.equal(matchSection('/admin', '', owner), null);
});

test('an upload form sits under Upload', () => {
  const trail = pageTrail('/upload', 'kind=pin', nobody);
  assert.equal(trail.parentHref, '/upload');
  assert.deepEqual(trail.crumbs?.map((crumb) => crumb.label), ['Upload', 'Pin']);
});

test('a post, pin, route, and photo name the record', () => {
  assert.equal(pageTrail('/posts/abc', '', nobody, 'Greasefest').crumbs?.at(-1)?.label, 'Greasefest');
  assert.equal(pageTrail('/pins/abc', '', nobody, 'Lookout').parentHref, '/pins');
  assert.equal(pageTrail('/routes/abc', '', nobody, 'Ridge').parentHref, '/routes');
  assert.equal(pageTrail('/routes/abc', '', nobody, 'Ridge').crumbs?.at(-1)?.label, 'Ridge');
  assert.equal(pageTrail('/photos/abc', '', nobody).crumbs?.at(-1)?.label, 'Photo');
  assert.deepEqual(pageTrail('/photos/abc', '', nobody).crumbs?.map((crumb) => crumb.label), ['Community', 'Photos', 'Photo']);
  assert.deepEqual(pageTrail('/photos', '', nobody).crumbs?.map((crumb) => crumb.label), ['Community', 'Photos']);
  assert.deepEqual(pageTrail('/pins', '', nobody).crumbs?.map((crumb) => crumb.label), ['Community', 'Pins']);
  assert.equal(pageTrail('/pins/abc', '', nobody, 'Lookout').crumbs?.at(-1)?.label, 'Lookout');
  assert.deepEqual(pageTrail('/routes', '', nobody).crumbs?.map((crumb) => crumb.label), ['Community', 'Routes']);
  assert.deepEqual(
    pageTrail('/weather/stations', '', nobody).crumbs?.map((crumb) => crumb.label),
    ['Conditions', 'Stations'],
  );
  assert.deepEqual(
    pageTrail('/sources', '', nobody).crumbs?.map((crumb) => crumb.label),
    ['Sources'],
  );
  assert.equal(
    MENU_SECTIONS.find((s) => s.href === '/weather')?.links.some((l) => l.href === '/weather/credits'),
    false,
  );
  assert.equal(
    MENU_SECTIONS.find((s) => s.href === '/weather')?.links.some((l) => l.href === '/weather/extremes'),
    false,
  );
});

test('header and footer link lists reach the main hubs', () => {
  assert.deepEqual(
    HEADER_NAV_LINKS.map((link) => link.href),
  TOP_PILL_NAV.map((link) => link.href),
  );
  assert.deepEqual(HEADER_NAV_LINKS.map((link) => link.label), [
    'Now',
    'Places',
    'Stations',
    'Webcams',
    'Map',
    'Community',
  ]);
  const footerHrefs = FOOTER_NAV_LINKS.map((link) => link.href);
  for (const href of TOP_PILL_NAV.map((link) => link.href).concat([PEAK_FINDER_LINK.href, '/members', '/photos', '/sources'])) {
    assert.ok(footerHrefs.includes(href), href);
  }
});

test('Conditions dropdown export still has four hub tabs', () => {
  assert.equal(CONDITIONS_DROPDOWN_LINKS.length, 4);
  assert.deepEqual(CONDITIONS_DROPDOWN_LINKS.map((link) => link.label), ['Now', 'Places', 'Stations', 'Webcams']);
  assert.deepEqual(headerDropdownLinks('/weather'), []);
});

test('grouped menu sections have titles and chips only, no subtitle line', () => {
  for (const section of MENU_SECTIONS.filter((s) => s.links.length > 0)) {
    assert.equal(Object.hasOwn(section, 'note'), false);
  }
});

test('hamburger lists six top destinations; only Community accordion', () => {
  assert.deepEqual(
    MENU_SECTIONS.map((section) => section.label),
    ['Now', 'Places', 'Stations', 'Webcams', 'Map', 'Community'],
  );
  const map = MENU_SECTIONS.find((s) => s.href === '/map');
  assert.ok(map && map.links.length === 0);
  const community = MENU_SECTIONS.find((s) => s.href === '/community');
  assert.ok(community);
  assert.deepEqual(menuAccordionLinks(community)[0], { href: '/community', label: 'Community' });
  assert.ok(menuAccordionLinks(community).some((l) => l.href === PEAK_FINDER_LINK.href));
  const places = MENU_SECTIONS.find((s) => s.href === '/weather?tab=places');
  assert.ok(places && places.links.length === 0);
});

test('community nav has no separate top-level Mountains row and no Peaks in Community', () => {
  assert.equal(MENU_SECTIONS.some((section) => section.href === '/peaks'), false);
  const community = MENU_SECTIONS.find((section) => section.href === '/community');
  assert.deepEqual(community?.links.map((link) => link.label), [
    'Posts', 'Members', 'Photos', 'Pins', 'Routes', PEAK_FINDER_LINK.label,
  ]);
});

test('section link lists include each section home first', () => {
  const community = matchSection('/posts', '', nobody);
  assert.deepEqual(community?.links[0], { href: '/community', label: 'Community' });
  assert.equal(linkOn('/community', '', '/community'), true);
  assert.equal(linkOn('/posts', '', '/community'), false);

  const weather = matchSection('/weather', '', nobody);
  assert.equal(weather?.label, 'Conditions');
  assert.deepEqual(weather?.links[0], { href: '/weather', label: 'Conditions' });
  assert.equal(linkOn('/weather', '', '/weather'), true);
  assert.equal(linkOn('/weather/stations', '', '/weather'), false);
  assert.equal(linkOn('/weather/stations', '', '/weather/stations'), true);
});

test('fishing lives under Conditions, outside community', () => {
  assert.equal(communitySection('/fishing'), false);
  assert.equal(conditionsSection('/fishing/freshwater'), true);
  assert.equal(conditionsSection('/peak-finder'), false);
  assert.equal(communitySection('/peak-finder'), true);

  const main = matchSection('/fishing', '', nobody);
  assert.equal(main?.id, 'weather');
  assert.equal(main?.links.some((link) => link.href === '/weather?tab=places'), true);

  const salt = pageTrail('/fishing/saltwater', '', nobody);
  assert.deepEqual(salt.crumbs?.map((crumb) => crumb.label), ['Conditions', 'Places']);
});

test('weather map labels distinguish interactive map from radar hub', () => {
  assert.equal(WEATHER_RADAR_LABEL, 'Radar');
  assert.equal(WEATHER_EXPLORE_MAP_LABEL, 'Weather map');
  assert.notEqual(WEATHER_RADAR_LABEL, WEATHER_EXPLORE_MAP_LABEL);
  assert.equal(MENU_SECTIONS.some((l) => l.links.some((x) => x.href === WEATHER_INTERACTIVE_MAP_HREF)), false);
});

test('state links stay on the Conditions hub page, not in the menu', () => {
  assert.equal(WEATHER_STATE_LINKS.length, 4);
  const menu = MENU_SECTIONS.flatMap((section) => section.links.map((link) => link.href));
  for (const link of WEATHER_STATE_LINKS) assert.equal(menu.includes(link.href), false);
});

test('weather sub-pages back up one level', () => {
  assert.equal(pageTrail('/weather/snow', '', nobody).parentHref, '/weather');
  const point = pageTrail('/weather/snow/avalanche/mwac', '', nobody, 'Mount Washington');
  assert.equal(point.parentHref, '/weather?tab=now&now=snow');
  assert.deepEqual(point.crumbs?.map((crumb) => crumb.label), ['Conditions', SNOW_AVALANCHE_LABEL, 'Mount Washington']);
});

test('the menu reaches every section and its sub-pages', () => {
  const hrefs = MENU_SECTIONS.flatMap((section) => [section.href, ...section.links.map((link) => link.href)]);
  for (const href of [
    '/weather', '/weather?tab=places', '/weather?tab=stations', '/weather?tab=webcams', '/peak-finder',
    '/map',
    '/community', '/photos', '/posts', '/members', '/pins', '/routes',
  ]) {
    assert.ok(hrefs.includes(href), href);
  }
  for (const stale of ['/map?preset=community', '/map?preset=fish', '/map?preset=hike', WEATHER_INTERACTIVE_MAP_HREF]) {
    assert.equal(hrefs.includes(stale), false, stale);
  }
  assert.deepEqual(menuAccountLinks(null), []);
});

test('headerTopPillId maps routes and hub tabs to the six pills', () => {
  const id = (pathname: string, search = '') => headerTopPillId(pathname, search, nobody);
  assert.equal(id('/weather'), 'now');
  assert.equal(id('/weather', '?tab=now'), 'now');
  assert.equal(id('/weather', '?tab=places'), 'places');
  assert.equal(id('/weather', '?tab=stations'), 'stations');
  assert.equal(id('/weather', '?tab=webcams'), 'webcams');
  assert.equal(id('/weather', '?now=radar'), 'now');
  assert.equal(id('/places/mount-marcy'), 'places');
  assert.equal(id('/peaks/adk46_algonquin_peak'), 'places');
  assert.equal(id('/weather/stations/KMWN'), 'stations');
  assert.equal(id('/weather/webcams/some-cam'), 'webcams');
  assert.equal(id('/map/weather'), 'map');
  assert.equal(id('/posts/abc'), 'community');
  assert.equal(id('/peak-finder'), 'community');
  assert.equal(id('/fishing/freshwater'), 'places');
  assert.equal(id('/'), null);
  assert.equal(id('/sources'), null);
});

test('headerSectionFor maps pathnames to header pills', () => {
  const href = (p: string, search = '', a: Parameters<typeof headerSectionFor>[1] = null) =>
    headerSectionFor(p, a, search)?.href ?? null;
  assert.equal(href('/weather'), '/weather');
  assert.equal(href('/weather', '?tab=places'), '/weather?tab=places');
  assert.equal(href('/peak-finder'), '/community');
  assert.equal(href('/peaks'), '/weather?tab=places');
  assert.equal(href('/places/mount-marcy'), '/weather?tab=places');
  assert.equal(href('/weather/stations/KMWN'), '/weather?tab=stations');
  assert.equal(href('/map'), '/map');
  assert.equal(href('/fishing/freshwater'), '/weather?tab=places');
  assert.equal(href('/community'), '/community');
  assert.equal(href('/posts/abc'), '/community');
  assert.equal(href('/user/someone'), '/community');
  assert.equal(href('/user/me', '', { handle: 'me', role: 'member' }), null);
  for (const p of ['/', '/sources', '/sign-in']) assert.equal(href(p), null, p);
});

test('headerDropdownLinks lists accordion chips for Community only', () => {
  const labels = (h: string) => headerDropdownLinks(h).map((l) => l.label);
  assert.deepEqual(labels('/weather'), []);
  assert.deepEqual(labels('/weather?tab=places'), []);
  assert.deepEqual(labels('/map'), []);
  assert.ok(labels('/community').includes('Posts'));
  const communitySection = MENU_SECTIONS.find((s) => s.href === '/community');
  assert.ok(communitySection);
  assert.deepEqual(
    headerDropdownLinks('/community').map((l) => l.label),
    communitySection.links.map((l) => l.label),
  );
  assert.deepEqual(headerDropdownLinks('/peak-finder'), []);
});

test('headerActiveHref marks the most specific subpage', () => {
  const tabs = CONDITIONS_DROPDOWN_LINKS;
  assert.equal(headerActiveHref('/weather/stations/KMWN', '', tabs), '/weather?tab=stations');
  assert.equal(headerActiveHref('/weather', '?tab=places', tabs), '/weather?tab=places');
  assert.equal(headerActiveHref('/weather', '', tabs), '/weather');
  assert.equal(headerActiveHref('/places/mount-marcy', '', tabs), '/weather?tab=places');
  assert.equal(headerActiveHref('/user/someone', '', COMMUNITY_LINKS_FROM_MENU()), '/members');
});

function COMMUNITY_LINKS_FROM_MENU() {
  return MENU_SECTIONS.find((s) => s.href === '/community')!.links;
}

test('Peak Finder is under Community in menu and breadcrumbs', () => {
  assert.equal(WEATHER_SECTION_LABEL, 'Conditions');
  const community = MENU_SECTIONS.find((section) => section.href === '/community');
  assert.ok(community?.links.some((link) => link.href === PEAK_FINDER_LINK.href));
  const trail = pageTrail('/peak-finder', '', nobody);
  assert.equal(trail.parentHref, '/community');
  assert.deepEqual(trail.crumbs?.map((crumb) => crumb.label), ['Community', PEAK_FINDER_LINK.label]);
});

test('Sources is in the footer, not the menu', () => {
  assert.equal(MENU_SECTIONS.some((section) => section.href === '/sources'), false);
  assert.ok(FOOTER_NAV_LINKS.some((link) => link.href === '/sources'));
});