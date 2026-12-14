import assert from 'node:assert/strict';
import test from 'node:test';
import {
  communitySection,
  headerActiveHref,
  headerDropdownLinks,
  headerSectionFor,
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
  WEATHER_EXPLORE_MAP_LABEL,
  WEATHER_RADAR_LABEL,
  WEATHER_SECTION_LABEL,
  WEATHER_STATE_LINKS,
} from './sections';
import { WEATHER_INTERACTIVE_MAP_HREF } from '@/lib/maps/map-types';

const nobody = null;

test('a peak crumb is Community / Peaks / name and backs up to the list', () => {
  const trail = pageTrail('/peaks/adk46_algonquin_peak', '', nobody, 'Algonquin Peak');
  assert.equal(trail.parentHref, '/peaks');
  assert.deepEqual(trail.crumbs?.map((crumb) => crumb.label), ['Community', 'Peaks', 'Algonquin Peak']);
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
  assert.deepEqual(pageTrail('/peaks', '', nobody).crumbs?.map((crumb) => crumb.label), ['Community', 'Peaks']);
  assert.equal(pageTrail('/peaks', '', nobody).parentHref, '/community');
  assert.deepEqual(pageTrail('/chat', '', nobody).crumbs?.map((crumb) => crumb.label), ['Community', 'Chat']);
  assert.deepEqual(pageTrail('/members', '', nobody).crumbs?.map((crumb) => crumb.label), ['Community', 'Members']);
  assert.deepEqual(pageTrail('/map', '', nobody).crumbs?.map((crumb) => crumb.label), ['Map']);
  assert.deepEqual(pageTrail('/map/community', '', nobody).crumbs?.map((crumb) => crumb.label), [
    'Map',
    'Community',
  ]);
  assert.equal(pageTrail('/map/community', '', nobody).parentHref, '/map');
  assert.deepEqual(pageTrail('/upload', '', nobody).crumbs?.map((crumb) => crumb.label), ['Upload']);
  assert.deepEqual(pageTrail('/weather', '', nobody).crumbs?.map((crumb) => crumb.label), ['Mountains']);
  assert.equal(pageTrail('/weather', '', nobody).parentHref, '/');
  assert.deepEqual(pageTrail('/weather/vermont', '', nobody).crumbs?.map((crumb) => crumb.label), ['Mountains', 'Vermont']);
  assert.equal(pageTrail('/weather/new-york', '', nobody).parentHref, '/weather');
  assert.deepEqual(pageTrail('/fishing', '', nobody).crumbs?.map((crumb) => crumb.label), ['Fishing']);
  assert.equal(pageTrail('/fishing', '', nobody).parentHref, '/');
  assert.equal(pageTrail('/', '', nobody).crumbs, null);
});

test('member pages stay in Community, except your own profile', () => {
  const jake = { handle: 'jake', role: 'admin' as const };
  assert.equal(communitySection('/user/jkiddf', jake), true);
  assert.equal(communitySection('/user/jake', jake), false);
  assert.equal(communitySection('/user/jake/pins', jake), false);
  assert.equal(communitySection('/peaks/adk46_algonquin_peak', null), true);
  assert.equal(linkOn('/user/jkiddf', '', '/members'), true);
  assert.equal(linkOn('/weather', '', '/weather/new-york'), false);
  assert.equal(linkOn('/weather/new-york', '', '/weather/new-york'), true);
  assert.equal(linkOn('/weather', '', '/weather/vermont'), false);
  assert.equal(linkOn('/weather/vermont', '', '/weather/vermont'), true);
  assert.equal(linkOn('/weather/new-hampshire', '', '/weather/new-york'), false);
  assert.equal(linkOn('/weather/new-hampshire/presidential-range/mount-washington', '', '/weather/new-hampshire'), false);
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
    ['Mountains', 'Stations'],
  );
  assert.deepEqual(
    pageTrail('/sources', '', nobody).crumbs?.map((crumb) => crumb.label),
    ['Sources'],
  );
  assert.deepEqual(
    pageTrail('/weather/places', '', nobody).crumbs?.map((crumb) => crumb.label),
    ['Mountains', 'Places'],
  );
  assert.equal(pageTrail('/weather/places', '', nobody).parentHref, '/weather');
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
    ['/weather', '/fishing', '/map', '/community'],
  );
  assert.deepEqual(HEADER_NAV_LINKS.map((link) => link.label), ['Mountains', 'Fishing', 'Map', 'Community']);
  const footerHrefs = FOOTER_NAV_LINKS.map((link) => link.href);
  for (const href of ['/weather', '/map', '/fishing', '/community', '/peaks', PEAK_FINDER_LINK.href, '/chat', '/members', '/photos', '/sources']) {
    assert.ok(footerHrefs.includes(href), href);
  }
});

test('grouped menu sections have titles and chips only, no subtitle line', () => {
  for (const section of MENU_SECTIONS.filter((s) => s.links.length > 0)) {
    assert.equal(Object.hasOwn(section, 'note'), false);
  }
});

test('hamburger accordion chip lists match desktop: section home first', () => {
  const weather = MENU_SECTIONS.find((s) => s.href === '/weather');
  const fishing = MENU_SECTIONS.find((s) => s.href === '/fishing');
  const community = MENU_SECTIONS.find((s) => s.href === '/community');
  assert.ok(weather && fishing && community);
  assert.deepEqual(menuAccordionLinks(weather)[0], { href: '/weather', label: 'Mountains' });
  assert.deepEqual(menuAccordionLinks(fishing)[0], { href: '/fishing', label: 'Fishing' });
  assert.deepEqual(menuAccordionLinks(community)[0], { href: '/community', label: 'Community' });
  assert.ok(menuAccordionLinks(weather).some((l) => l.href === '/weather/snow'));
  assert.ok(menuAccordionLinks(weather).some((l) => l.href === '/weather/radar'));
});

test('community nav has no separate top-level Peaks row', () => {
  assert.equal(MENU_SECTIONS.some((section) => section.href === '/peaks'), false);
  const community = MENU_SECTIONS.find((section) => section.href === '/community');
  assert.deepEqual(community?.links.map((link) => link.label), [
    'Posts', 'Chat', 'Members', 'Pins', 'Peaks',
  ]);
});

test('section link lists include each section home first', () => {
  const community = matchSection('/chat', '', nobody);
  assert.deepEqual(community?.links[0], { href: '/community', label: 'Community' });
  assert.equal(linkOn('/community', '', '/community'), true);
  assert.equal(linkOn('/chat', '', '/community'), false);

  const weather = matchSection('/weather', '', nobody);
  assert.equal(weather?.label, 'Mountains');
  assert.deepEqual(weather?.links[0], { href: '/weather', label: 'Mountains' });
  assert.equal(linkOn('/weather', '', '/weather'), true);
  assert.equal(linkOn('/weather/stations', '', '/weather'), false);
  assert.equal(linkOn('/weather/stations', '', '/weather/stations'), true);
});

test('fishing is its own section, outside community', () => {
  assert.equal(communitySection('/fishing'), false);
  assert.equal(communitySection('/fishing/stocking'), false);

  const main = matchSection('/fishing', '', nobody);
  assert.equal(main?.id, 'fishing');
  assert.equal(main?.label, 'Fishing');
  assert.equal(main?.landing, false);
  assert.deepEqual(main?.links[0], { href: '/fishing', label: 'Fishing' });
  assert.equal(linkOn('/fishing', '', '/fishing'), true);
  assert.equal(linkOn('/fishing/saltwater', '', '/fishing'), false);
  assert.equal(main?.links.some((link) => link.href === '/fishing/saltwater'), true);
  assert.equal(main?.links.some((link) => link.href === '/fishing/freshwater'), true);
  assert.equal(linkOn('/fishing', '', '/fishing/saltwater'), false);
  assert.equal(linkOn('/fishing/saltwater', '', '/fishing/saltwater'), true);
  assert.equal(linkOn('/fishing/saltwater', '', '/fishing/freshwater'), false);
  assert.equal(
    MENU_SECTIONS.find((s) => s.href === '/fishing')?.links.some((l) => l.href === '/fishing/stocking'),
    false,
  );

  const guides = pageTrail('/fishing/guides', '', nobody);
  assert.deepEqual(guides.crumbs?.map((crumb) => crumb.label), ['Fishing', 'Guides']);

  const salt = pageTrail('/fishing/saltwater', '', nobody);
  assert.deepEqual(salt.crumbs?.map((crumb) => crumb.label), ['Fishing', 'Saltwater']);
  assert.equal(linkOn('/fishing/saltwater/great-kills', '', '/fishing/saltwater'), true);
  assert.deepEqual(pageTrail('/fishing/saltwater/great-kills', '', nobody, 'Great Kills').crumbs?.map((crumb) => crumb.label), ['Fishing', 'Saltwater', 'Great Kills']);

  assert.equal(linkOn('/fishing/01362500', '', '/fishing/freshwater'), true);
  assert.equal(linkOn('/fishing/01362500', '', '/fishing/saltwater'), false);
  const spot = pageTrail('/fishing/01362500', '', nobody, 'Esopus Creek');
  assert.equal(spot.parentHref, '/fishing/freshwater');
  assert.deepEqual(spot.crumbs?.map((crumb) => crumb.label), ['Fishing', 'Freshwater', 'Esopus Creek']);
  assert.deepEqual(pageTrail('/fishing/01362500', '', nobody).crumbs?.map((crumb) => crumb.label), ['Fishing', 'Freshwater', 'Gauge']);
});

test('weather map labels distinguish interactive map from radar hub', () => {
  assert.equal(WEATHER_RADAR_LABEL, 'Radar');
  assert.equal(WEATHER_EXPLORE_MAP_LABEL, 'Weather map');
  assert.notEqual(WEATHER_RADAR_LABEL, WEATHER_EXPLORE_MAP_LABEL);
  const weatherMenu = MENU_SECTIONS.find((s) => s.href === '/weather');
  assert.equal(
    weatherMenu?.links.find((l) => l.href === '/weather/radar')?.label,
    WEATHER_RADAR_LABEL,
  );
  // The weather map is reached from the Map section, not repeated under Mountains.
  assert.equal(weatherMenu?.links.some((l) => l.href === WEATHER_INTERACTIVE_MAP_HREF), false);
});

test('state links stay on the Mountains page, not in the menu', () => {
  assert.equal(WEATHER_STATE_LINKS.length, 4);
  assert.deepEqual(WEATHER_STATE_LINKS.map((link) => link.label), ['NY', 'VT', 'NH', 'ME']);
  const menu = MENU_SECTIONS.flatMap((section) => section.links.map((link) => link.href));
  for (const link of WEATHER_STATE_LINKS) assert.equal(menu.includes(link.href), false);
});

test('weather sub-pages back up one level', () => {
  assert.equal(pageTrail('/weather/snow', '', nobody).parentHref, '/weather');
  assert.equal(pageTrail('/weather/radar', '', nobody).parentHref, '/weather');
  assert.deepEqual(pageTrail('/weather/radar', '', nobody).crumbs?.map((crumb) => crumb.label), [
    'Mountains',
    WEATHER_RADAR_LABEL,
  ]);
  assert.equal(
    MENU_SECTIONS.find((s) => s.href === '/weather')?.links.find((l) => l.href === '/weather/radar')?.label,
    WEATHER_RADAR_LABEL,
  );
  assert.equal(pageTrail('/weather/snow/avalanche', '', nobody).parentHref, '/weather/snow');
  const point = pageTrail('/weather/snow/avalanche/mwac', '', nobody, 'Mount Washington');
  assert.equal(point.parentHref, '/weather/snow/avalanche');
  assert.deepEqual(point.crumbs?.map((crumb) => crumb.label), ['Mountains', 'Snow', 'Avalanche', 'Mount Washington']);
});

test('the menu reaches every section and its sub-pages', () => {
  const hrefs = MENU_SECTIONS.flatMap((section) => [section.href, ...section.links.map((link) => link.href)]);
  for (const href of [
    '/weather', '/weather/stations', '/weather/forecast', '/weather/alerts',
    '/weather/snow', '/weather/radar', '/peak-finder',
    '/map',
    '/fishing', '/fishing/freshwater', '/fishing/saltwater', '/fishing/guides',
    '/community', '/posts', '/chat', '/members', '/pins', '/peaks',
  ]) {
    assert.ok(hrefs.includes(href), href);
  }
  for (const href of ['/weather/snow/avalanche', '/weather/webcams', '/photos', '/routes', '/map/weather']) {
    assert.equal(hrefs.includes(href), false, `not in header menu: ${href}`);
  }
  assert.equal(MENU_SECTIONS.some((section) => section.href === '/peaks'), false);
  assert.deepEqual(MENU_SECTIONS.map((section) => section.label), ['Mountains', 'Fishing', 'Map', 'Community']);
  assert.deepEqual(menuAccountLinks(null), []);
  const admin = menuAccountLinks({ handle: 'jake', role: 'admin' }).map((link) => link.href);
  assert.deepEqual(admin, ['/user/jake', '/upload', '/account', '/admin']);
  const pending = menuAccountLinks({ handle: 'new', role: 'pending' }).map((link) => link.href);
  assert.ok(!pending.includes('/upload'));
});

test('headerSectionFor maps pathnames to header sections', () => {
  const href = (p: string, a: Parameters<typeof headerSectionFor>[1] = null) => headerSectionFor(p, a)?.href ?? null;
  assert.equal(href('/weather'), '/weather');
  assert.equal(href('/peak-finder'), '/weather');
  assert.equal(href('/weather/stations/KMWN'), '/weather');
  assert.equal(href('/map'), '/map');
  assert.equal(href('/map/weather'), '/map');
  assert.equal(href('/fishing/freshwater'), '/fishing');
  assert.equal(href('/community'), '/community');
  assert.equal(href('/posts/abc'), '/community');
  assert.equal(href('/user/someone'), '/community');
  assert.equal(href('/user/me', { handle: 'me', role: 'member' }), null);
  for (const p of ['/', '/sources', '/sign-in', '/weatherish']) assert.equal(href(p), null, p);
});

test('headerDropdownLinks come from the menu lists', () => {
  const labels = (h: string) => headerDropdownLinks(h).map((l) => l.label);
  assert.deepEqual(headerDropdownLinks('/map'), []);
  assert.deepEqual(labels('/fishing'), ['Freshwater', 'Saltwater', 'Guides']);
  assert.ok(labels('/weather').includes('Stations'));
  assert.ok(labels('/weather').includes('Snow'));
  assert.equal(labels('/weather').includes('Avalanche'), false);
  assert.equal(labels('/weather').includes('Webcams'), false);
  assert.ok(labels('/community').includes('Posts'));
  assert.equal(labels('/community').includes('Photos'), false);
  for (const href of ['/weather', '/fishing', '/community']) {
    assert.ok(!headerDropdownLinks(href).some((l) => l.href === href), `${href} home not repeated`);
  }
  assert.deepEqual(headerDropdownLinks('/peak-finder'), []);
  assert.ok(labels('/weather').includes(PEAK_FINDER_LINK.label));
});

test('headerActiveHref marks the most specific subpage', () => {
  const weather = headerDropdownLinks('/weather');
  assert.equal(headerActiveHref('/weather/stations/KMWN', '', weather), '/weather/stations');
  assert.equal(headerActiveHref('/weather/snow/avalanche', '', weather), '/weather/snow');
  assert.equal(headerActiveHref('/weather/stations', '?kind=cameras', weather), '/weather/stations');
  assert.equal(headerActiveHref('/photos', '', headerDropdownLinks('/community')), '/posts');
  assert.equal(headerActiveHref('/routes', '', headerDropdownLinks('/community')), '/pins');
  assert.equal(headerActiveHref('/weather', '', weather), null);
  assert.equal(headerActiveHref('/map/weather', '', headerDropdownLinks('/map')), null);
  assert.equal(headerActiveHref('/map', '', headerDropdownLinks('/map')), null);
  assert.equal(headerActiveHref('/user/someone', '', headerDropdownLinks('/community')), '/members');
});

test('Mountains holds the weather pages and Peak Finder; Peak Finder backs up to it', () => {
  assert.equal(WEATHER_SECTION_LABEL, 'Mountains');
  const mountains = MENU_SECTIONS.find((section) => section.href === '/weather');
  for (const label of ['Forecasts', 'Alerts', 'Snow', 'Stations', 'Radar', PEAK_FINDER_LINK.label]) {
    assert.ok(mountains?.links.some((link) => link.label === label), label);
  }
  for (const label of ['Avalanche', 'Webcams']) {
    assert.equal(mountains?.links.some((link) => link.label === label), false, label);
  }
  const trail = pageTrail('/peak-finder', '', nobody);
  assert.equal(trail.parentHref, '/weather');
  assert.deepEqual(trail.crumbs?.map((crumb) => crumb.label), ['Mountains', PEAK_FINDER_LINK.label]);
});

test('Sources is in the footer, not the menu', () => {
  assert.equal(MENU_SECTIONS.some((section) => section.href === '/sources'), false);
  assert.ok(FOOTER_NAV_LINKS.some((link) => link.href === '/sources'));
});

test('Fishing lists freshwater, saltwater and guides', () => {
  const fishing = MENU_SECTIONS.find((section) => section.href === '/fishing');
  assert.deepEqual(fishing?.links.map((link) => link.href), ['/fishing/freshwater', '/fishing/saltwater', '/fishing/guides']);
});
