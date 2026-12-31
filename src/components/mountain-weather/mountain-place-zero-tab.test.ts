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
  assert.doesNotMatch(page, /ForecastBriefingSection/);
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
  const moreIdx = page.indexOf('<PlaceMoreLinksSection');
  assert.ok(mapIdx >= 0 && moreIdx > mapIdx);
});

test('place page inlines source tags and also-see rows', () => {
  assert.match(page, /placeLinkBuckets/);
  assert.match(page, /sourceRows=\{pageExtras\.sources\.rows\}/);
  assert.match(forecastDash, /<PlaceSectionSourceTags rows=\{sourceRows\} variant="matrix"/);
  assert.match(forecastDash, /<ForecastMatrix[^>]*sources=\{sources\}/);
  assert.match(forecastMatrix, /\{showDetails \? sources : null\}/);
  assert.match(forecastDash, /moreLinks=\{[^}]*<PlaceAlsoSeeRow/);
  // Every webcam, radar and station card there already credits its own source.
  assert.doesNotMatch(live, /PlaceSectionSourceTags/);
  // The snow card's tabs credit their own sources; its reference links are in More links.
  assert.doesNotMatch(snowCard, /PlaceAlsoSeeRow|PlaceSectionSourceTags/);
  assert.match(page, /snowLinks=\{buckets\.snowLinks\}/);
  assert.doesNotMatch(page, /PlacePageSourcesFooter/);
  assert.doesNotMatch(page, /PlaceLandAccessSection/);
});

test('sun and moon rows live on forecast matrix not header strip', () => {
  assert.doesNotMatch(page, /sunMoreHref/);
  assert.doesNotMatch(forecastDash, /PlaceSunTimes/);
  assert.match(forecastMatrix, /moonEventsForDay/);
  assert.match(forecastMatrix, />\s*Moon\s*</);
});

test('avg guidance uses flat collapsible with pills on snow card', () => {
  assert.match(snowCard, /AvgForecastGuidanceFlat/);
  assert.match(avgFlat, /FlatCollapsible/);
  assert.match(avgFlat, /chipClass/);
  assert.match(avgFlat, /mergeAvgDateGrids/);
  assert.doesNotMatch(avgFlat, /CollapsibleSection/);
});

test('map preview shows coordinates in caption', () => {
  assert.match(mapPreview, /toFixed\(4\)/);
});

test('all reporting stations share one scrolling row', () => {
  assert.match(live, /<StationCards rows=\{reporting\}/);
  assert.doesNotMatch(live, /SeeMoreToggle/);
  assert.match(live, /<ThumbRow label="Stations">/);
  assert.match(live, /buildUnifiedPlaceStations|readPlaceLiveSection/);
  assert.match(live, /hasStationHere \? 'Stations' : 'Nearby stations'/);
  assert.doesNotMatch(live, /No station on this summit/);
  assert.doesNotMatch(live, /Snow depth stations/);
  assert.doesNotMatch(live, /PlaceSnowGroundStationList/);
  assert.match(snowGroundList, /See more snow stations/);
});

test('nearby peaks sit inside the More links dropdown with distances', () => {
  const peaks = readFileSync(new URL('./PlaceNearbyPeaksList.tsx', import.meta.url), 'utf8');
  const more = readFileSync(new URL('./PlaceMoreLinksSection.tsx', import.meta.url), 'utf8');
  assert.match(more, /<PlaceNearbyPeaksList/);
  assert.match(peaks, /Nearby peaks/);
  assert.match(peaks, /mountain/);
  assert.match(peaks, /distanceM/);
});

test('place map preview sits in the page and floats only beside it on very wide windows', () => {
  const css = readFileSync(new URL('../../app/styles/map-overlay.css', import.meta.url), 'utf8');
  const wide = css.indexOf('@media (min-width: 98rem)');
  assert.ok(wide > 0);
  assert.doesNotMatch(css.slice(css.indexOf('.page-map-preview {'), wide), /position: fixed/);
  assert.match(css.slice(wide), /position: fixed/);
});

test('site footer has brand and hub nav', () => {
  const footer = readFileSync(new URL('../hub/SiteFooter.tsx', import.meta.url), 'utf8');
  assert.match(footer, /Bannquet/);
  assert.match(footer, /FOOTER_NAV_LINKS/);
  assert.match(footer, /max-w-6xl/);
});

test('Adirondack snow card links ADK Avy Observations', () => {
  assert.match(page, /sectionId=\{sectionId\}/);
  assert.match(page, /placeLinkBuckets/);
  assert.match(snow, /AdirondackAvalancheCommunityNote/);
  assert.doesNotMatch(snow, /SnowResourceLinks/);
  assert.doesNotMatch(snow, /SnowLinksChips/);
  const adkNote = readFileSync(new URL('./AdirondackAvalancheCommunityNote.tsx', import.meta.url), 'utf8');
  assert.match(adkNote, /ADK_AVY_OBSERVATIONS_URL/);
  // NY DEC does forecast the Adirondacks, so "none" is only said when its bulletin is not current.
  assert.match(adkNote, /noCurrentForecast \? 'No current official avalanche forecast here/);
});

test('main stack order: forecast card then live strip (briefing inside forecast)', () => {
  const forecastIdx = page.indexOf('ForecastDashboardCard');
  const liveIdx = page.indexOf('PlaceLiveSection');
  const forecastCard = readFileSync(new URL('./smart-card/ForecastDashboardCard.tsx', import.meta.url), 'utf8');
  assert.ok(forecastIdx >= 0 && liveIdx > forecastIdx);
  const briefingIdx = forecastCard.indexOf('<ForecastBriefing');
  assert.ok(briefingIdx >= 0 && forecastCard.indexOf('<ForecastMatrix') > briefingIdx, 'briefing sits above the chart');
});

test('webcams and radar strip sit above #live stations panel', () => {
  const webcamsIdx = live.indexOf('PlaceWebcamsGrid');
  const radarIdx = live.indexOf('PlaceRadarSnowMapsStrip');
  const liveIdIdx = live.indexOf('id="live"');
  const stationsIdx = live.indexOf('<StationCards rows={reporting}');
  assert.ok(webcamsIdx >= 0 && radarIdx > webcamsIdx && liveIdIdx > radarIdx && stationsIdx > liveIdIdx);
  assert.match(webcams, /<ThumbRow label="Webcams">/);
  assert.match(radarStrip, /id="radar"/);
  assert.match(radarStrip, /All radar maps/);
  assert.match(radarStrip, /\/weather\/radar/);
  assert.match(radarStrip, /<ThumbRow label="Radar and snowfall maps">/);
  assert.match(radarStrip, /<dialog/);
});

test('unified page moves snow gauges to live and hides list on snow card', () => {
  assert.match(page, /readPlaceLiveSection/);
  assert.match(live, /snowGroundRows/);
  const liveSection = readFileSync(new URL('./PlaceLiveSection.tsx', import.meta.url), 'utf8');
  assert.match(liveSection, /snowGroundRows/);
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