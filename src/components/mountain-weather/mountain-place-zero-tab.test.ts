import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const page = readFileSync(new URL('./MountainPlacePageContent.tsx', import.meta.url), 'utf8');
const hero = readFileSync(new URL('../home/HomePlaceSelector.tsx', import.meta.url), 'utf8');
const live = readFileSync(new URL('./LiveStationsSection.tsx', import.meta.url), 'utf8');
const snow = readFileSync(new URL('./smart-card/SnowDashboardCard.tsx', import.meta.url), 'utf8');
const snowGroundList = readFileSync(new URL('./PlaceSnowGroundStationList.tsx', import.meta.url), 'utf8');
const maps = readFileSync(new URL('./MapsSection.tsx', import.meta.url), 'utf8');

test('unified place page drops tab switcher and stacks main sections', () => {
  assert.doesNotMatch(page, /<Switcher/);
  assert.match(page, /ForecastDashboardCard/);
  assert.match(page, /ForecastBriefingSection/);
  assert.match(page, /PlaceLegacyTabScroll/);
  assert.match(page, /Live stations &/);
});

test('more view uses back link and MoreTabBento', () => {
  assert.match(page, /Back to/);
  assert.match(page, /MoreTabBento/);
});

test('hero more button links to tab=more', () => {
  assert.match(hero, /More info for/);
  assert.match(hero, /name="more"/);
  assert.match(hero, /moreHref/);
});

test('live and snow use See more toggles', () => {
  assert.match(live, /See more stations/);
  assert.match(live, /Snow depth stations/);
  assert.match(live, /PlaceSnowGroundStationList/);
  assert.match(snowGroundList, /See more snow stations/);
});

test('unified page moves snow gauges to live and hides list on snow card', () => {
  assert.match(page, /snowGroundRows=\{snowData\?\.onTheGround\}/);
  assert.match(page, /hideStationList/);
  assert.match(snow, /hideStationList/);
  assert.match(snow, /PlaceSnowGroundStationList/);
});

test('radar section exposes all radars control when flat', () => {
  assert.match(maps, /flatLayout/);
  assert.match(maps, /aria-label="All radars"/);
  assert.match(maps, /\/weather\/radar/);
});

test('legacy tab hash helpers exist in mountain-place-tabs', () => {
  const tabs = readFileSync(new URL('../../lib/mountain-weather/mountain-place-tabs.ts', import.meta.url), 'utf8');
  assert.match(tabs, /mountainPlaceLegacyHash/);
  assert.match(tabs, /mountainPlaceIsMoreView/);
});