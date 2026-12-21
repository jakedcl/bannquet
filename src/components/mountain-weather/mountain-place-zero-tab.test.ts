import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const page = readFileSync(new URL('./MountainPlacePageContent.tsx', import.meta.url), 'utf8');
const hero = readFileSync(new URL('../home/HomePlaceSelector.tsx', import.meta.url), 'utf8');
const live = readFileSync(new URL('./LiveStationsSection.tsx', import.meta.url), 'utf8');
const webcams = readFileSync(new URL('./smart-card/PlaceWebcamsGrid.tsx', import.meta.url), 'utf8');
const snow = readFileSync(new URL('./smart-card/SnowDashboardCard.tsx', import.meta.url), 'utf8');
const snowGroundList = readFileSync(new URL('./PlaceSnowGroundStationList.tsx', import.meta.url), 'utf8');
const radarStrip = readFileSync(new URL('./PlaceRadarSnowMapsStrip.tsx', import.meta.url), 'utf8');
const forecastDash = readFileSync(new URL('./smart-card/ForecastDashboardCard.tsx', import.meta.url), 'utf8');
const forecastMatrix = readFileSync(new URL('./smart-card/ForecastMatrix.tsx', import.meta.url), 'utf8');
const snowCard = readFileSync(new URL('./smart-card/SnowDashboardCard.tsx', import.meta.url), 'utf8');
const avgFlat = readFileSync(new URL('./AvgForecastGuidanceFlat.tsx', import.meta.url), 'utf8');
const mapPreview = readFileSync(new URL('../map/PageMapPreview.tsx', import.meta.url), 'utf8');
const tabs = readFileSync(new URL('../../lib/mountain-weather/mountain-place-tabs.ts', import.meta.url), 'utf8');

test('unified place page drops tab switcher and stacks main sections', () => {
  assert.doesNotMatch(page, /<Switcher/);
  assert.match(page, /ForecastDashboardCard/);
  assert.match(page, /ForecastBriefingSection/);
  assert.match(page, /PlaceLegacyTabScroll/);
  assert.doesNotMatch(page, /MapsSection/);
  assert.doesNotMatch(page, /MoreTabBento/);
  assert.doesNotMatch(page, /mountainPlaceIsMoreView/);
  assert.doesNotMatch(page, /SkySection/);
  assert.doesNotMatch(page, /AirQualitySection/);
  assert.doesNotMatch(page, /PlaceFactsSection/);
});

test('no separate More view or hero more button', () => {
  assert.doesNotMatch(page, /Back to/);
  assert.doesNotMatch(page, /\?tab=more/);
  assert.doesNotMatch(hero, /moreHref/);
  assert.doesNotMatch(hero, /More info for/);
  assert.match(tabs, /raw === 'more'\) return 'forecast'/);
});

test('footer sections sit below map preview', () => {
  const mapIdx = page.indexOf('<PageMapPreview');
  const peaksIdx = page.indexOf('<PlaceNearbyPeaksSection');
  const landIdx = page.indexOf('<PlaceLandAccessSection');
  const sourcesIdx = page.indexOf('<PlacePageSourcesFooter');
  assert.ok(mapIdx >= 0 && peaksIdx > mapIdx && landIdx > peaksIdx && sourcesIdx > landIdx);
});

test('sun and moon rows live on forecast matrix not header strip', () => {
  assert.doesNotMatch(page, /sunMoreHref/);
  assert.doesNotMatch(forecastDash, /PlaceSunTimes/);
  assert.match(forecastMatrix, /moonEventsForDay/);
  assert.match(forecastMatrix, />\s*Moon\s*</);
});

test('avg guidance uses flat collapsible with pills on snow card', () => {
  assert.match(snowCard, /variant="flat"/);
  assert.match(avgFlat, /FlatCollapsible/);
  assert.match(avgFlat, /chipClass/);
  assert.doesNotMatch(avgFlat, /CollapsibleSection/);
});

test('map preview shows coordinates in caption', () => {
  assert.match(mapPreview, /toFixed\(4\)/);
});

test('live and snow use See more toggles', () => {
  assert.match(live, /See more stations/);
  assert.match(live, /Snow depth stations/);
  assert.match(live, /PlaceSnowGroundStationList/);
  assert.match(snowGroundList, /See more snow stations/);
});

test('main stack order: forecast, briefing, then live strip content', () => {
  const forecastIdx = page.indexOf('ForecastDashboardCard');
  const briefingIdx = page.indexOf('ForecastBriefingSection');
  const liveIdx = page.indexOf('LiveStationsSection');
  assert.ok(forecastIdx >= 0 && briefingIdx > forecastIdx && liveIdx > briefingIdx);
});

test('webcams and radar strip sit above #live stations panel', () => {
  const webcamsIdx = live.indexOf('PlaceWebcamsGrid');
  const radarIdx = live.indexOf('PlaceRadarSnowMapsStrip');
  const liveIdIdx = live.indexOf('id="live"');
  const stationsIdx = live.indexOf('See more stations');
  assert.ok(webcamsIdx >= 0 && radarIdx > webcamsIdx && liveIdIdx > radarIdx && stationsIdx > liveIdIdx);
  assert.match(webcams, /overflow-x-auto/);
  assert.match(webcams, /flex-nowrap/);
  assert.match(radarStrip, /id="radar"/);
  assert.match(radarStrip, /aria-label="All radars"/);
  assert.match(radarStrip, /\/weather\/radar/);
  assert.match(radarStrip, /overflow-x-auto/);
  assert.match(radarStrip, /flex-nowrap/);
  assert.match(radarStrip, /<dialog/);
});

test('unified page moves snow gauges to live and hides list on snow card', () => {
  assert.match(page, /snowGroundRows=\{snowData\?\.onTheGround\}/);
  assert.match(page, /hideStationList/);
  assert.match(snow, /hideStationList/);
  assert.match(snow, /PlaceSnowGroundStationList/);
});

test('snow block follows live stream before map preview', () => {
  const liveStreamIdx = page.indexOf('label="Live readings"');
  const snowIdx = page.indexOf('<SnowDashboardCard');
  const mapIdx = page.indexOf('<PageMapPreview');
  assert.ok(liveStreamIdx >= 0 && snowIdx > liveStreamIdx && mapIdx > snowIdx);
});

test('legacy tab hash helpers exist in mountain-place-tabs', () => {
  assert.match(tabs, /mountainPlaceLegacyHash/);
});