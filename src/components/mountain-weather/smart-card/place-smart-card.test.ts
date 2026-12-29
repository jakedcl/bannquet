import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const page = readFileSync(
  new URL('../MountainPlacePageContent.tsx', import.meta.url),
  'utf8',
);

test('place page uses smart-card dashboards and drops forecast intro', () => {
  assert.match(page, /ForecastDashboardCard/);
  assert.match(page, /SnowDashboardCard/);
  const live = readFileSync(new URL('../LiveStationsSection.tsx', import.meta.url), 'utf8');
  assert.match(live, /PlaceRadarSnowMapsStrip/);
  assert.doesNotMatch(page, /MoreTabBento/);
  assert.match(readFileSync(new URL('./ForecastDashboardCard.tsx', import.meta.url), 'utf8'), /PlaceSectionSourceTags/);
  assert.doesNotMatch(page, /PlacePageSourcesFooter/);
  assert.doesNotMatch(page, /MountainPlaceForecastStrip/);
  assert.doesNotMatch(page, /ForecastBriefingSection/);
  assert.doesNotMatch(page, /ForecastTabIntro/);
  assert.doesNotMatch(page, /MountainPlaceForecastCard/);
});

test('removed verbose live tab intro', () => {
  const live = readFileSync(new URL('../LiveStationsSection.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(live, /Live readings from weather stations/);
  assert.doesNotMatch(live, /Observer reports/);
});

test('snow dashboard has no verbose tab intro', () => {
  const snow = readFileSync(new URL('./SnowDashboardCard.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(snow, /Snow measured near this/);
});

test('snow dashboard caps storm reports and avoids doubled ET labels', () => {
  const snow = readFileSync(new URL('./SnowDashboardCard.tsx', import.meta.url), 'utf8');
  assert.match(snow, /STORM_REPORT_CAP = 5/);
  assert.doesNotMatch(snow, /formatEt\(e\.valid\)\} ET/);
});