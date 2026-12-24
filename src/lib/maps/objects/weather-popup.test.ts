import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { primeCatalogSlicesForTests } from '@/lib/maps/related-links-test-prime';
import { alertTimeLabel, weatherAlertPopupModel, weatherPopupModel } from './weather-popup';

before(async () => {
  await primeCatalogSlicesForTests();
});

const base = { href: null, detail: null, source: null, lat: 44.3659, lng: -73.9031 };

test('a station popup names its type as the kind, credits its source and links its own page first', () => {
  const model = weatherPopupModel({
    ...base, type: 'weather-station', name: 'Whiteface Summit', href: '/weather/stations/wf', detail: 'station:summit',
    source: 'NYSM',
  });
  assert.equal(model.kindLabel, 'Summit station');
  assert.deepEqual(model.details, []);
  assert.equal(model.source?.name, 'NYS Mesonet');
  assert.equal(model.links[0].href, '/weather/stations/wf');
  assert.equal(model.reading, undefined);
});

test('the six station types each get their own kind', () => {
  const kinds = ['summit', 'mountainside', 'road', 'airport', 'weather', 'observer'].map(
    (type) => weatherPopupModel({ ...base, type: 'weather-station', name: 'S', detail: `station:${type}` }).kindLabel,
  );
  assert.equal(new Set(kinds).size, 6);
  assert.ok(kinds.every((kind) => kind.endsWith('station')));
});

test('no page link when the point has none, and an empty detail shows no lines', () => {
  const model = weatherPopupModel({ ...base, type: 'weather-aqi', name: 'Air', href: '#', lat: 40, lng: -100 });
  assert.equal(model.links.length, 0);
  assert.deepEqual(model.details, []);
});

test('a live observation puts its temperature in the reading, tagged Measured with its age', () => {
  const model = weatherPopupModel({
    ...base, type: 'weather-observation', name: 'Mount Washington', href: '/weather/stations/mwo',
    detail: '-4° · wind 62 · 12m ago', source: 'MWO',
  });
  assert.deepEqual(model.reading, { value: '-4°', label: 'Temperature', tag: 'Measured', age: '12m ago' });
  assert.deepEqual(model.details, ['Wind 62']);
  assert.equal(model.source?.name, 'Mount Washington Observatory');
});

test('an observation with no temperature has no reading but keeps what it says', () => {
  const model = weatherPopupModel({ ...base, type: 'weather-observation', name: 'X', detail: 'Live' });
  assert.equal(model.reading, undefined);
  assert.deepEqual(model.details, ['Live']);
});

test('a forecast point puts its high in the reading, tagged Forecast', () => {
  const model = weatherPopupModel({
    ...base, type: 'weather-forecast', name: 'Mount Marcy', detail: 'Snow likely · H 24° · wind 10 mph', source: 'NWS grid forecast',
  });
  assert.deepEqual(model.reading, { value: '24°', label: 'High', tag: 'Forecast' });
  assert.deepEqual(model.details, ['Snow likely', 'Wind 10 mph']);
  assert.equal(model.hideGridForecastChip, true);
});

test('a snow report and an air monitor each keep their one reading and honest tag', () => {
  const lsr = weatherPopupModel({ ...base, type: 'weather-lsr', name: 'Lake Placid, NY', detail: '8 in', source: 'IEM LSR' });
  assert.deepEqual(lsr.reading, { value: '8 in', label: 'Snowfall report', tag: 'Reported' });

  const aqi = weatherPopupModel({ ...base, type: 'weather-aqi', name: 'Monitor', detail: 'PM2.5 AQI 45 (Good)', source: 'AirNow' });
  assert.equal(aqi.reading?.value, '45');
  assert.equal(aqi.reading?.tag, 'Measured');
});

test('webcam, snow sensor and place popups say what they are and credit their source', () => {
  const cam = weatherPopupModel({ ...base, type: 'weather-webcam', name: 'Whiteface cam', href: '/weather/webcams/wf', detail: 'measured', source: 'UASRC' });
  assert.equal(cam.kindLabel, 'Webcam');
  assert.deepEqual(cam.details, []);
  assert.equal(cam.source?.name, 'UASRC');
  assert.equal(cam.links[0].href, '/weather/webcams/wf');

  const snow = weatherPopupModel({ ...base, type: 'weather-snow', name: 'Snow site', detail: 'Summit', source: 'NOHRSC' });
  assert.equal(snow.kindLabel, 'Snow sensor');
  assert.equal(snow.source?.name, 'NOAA NOHRSC');

  const place = weatherPopupModel({ ...base, type: 'weather-place', name: 'Mount Marcy', href: '/weather/x', detail: 'Summit', source: 'places' });
  assert.equal(place.kindLabel, 'Mountain');
});

test('mountain forecast popup does not duplicate Open and Forecast links', () => {
  const href = '/places/mount-marcy';
  const model = weatherPopupModel({
    type: 'weather-place',
    name: 'Mount Marcy',
    href,
    detail: null,
    source: 'places',
    lat: 44.112_778,
    lng: -73.923_889,
  });
  const hrefs = model.links.map((link) => link.href);
  assert.equal(hrefs.filter((h) => h === href).length, 1);
  assert.ok(!model.links.some((link) => link.label.startsWith('Forecast ·')));
});

test('paired challenge lists show on the mountain place popup', () => {
  const model = weatherPopupModel({
    type: 'weather-place',
    name: 'Mount Marcy',
    href: '/places/mount-marcy',
    detail: 'Summit',
    source: 'places',
    challengeLists: ['ADK 46'],
    lat: 44.112_778,
    lng: -73.923_889,
  });
  assert.ok(model.details?.some((line) => line.includes('ADK 46')));
});

test('avalanche zone popups name the center and keep the layer marker out of the text', () => {
  const model = weatherPopupModel({
    ...base, type: 'weather-avalanche', name: 'Presidential Range', href: '/weather/snow/avalanche', detail: 'avalanche', source: 'MWAC',
  });
  assert.equal(model.kindLabel, 'Avalanche center zone');
  assert.deepEqual(model.details, []);
  assert.equal(model.source?.name, 'Mount Washington Avalanche Center');
  assert.equal(model.links[0].href, '/weather/snow/avalanche');
});

test('an unknown source code is shown as it is', () => {
  const model = weatherPopupModel({ ...base, type: 'weather-station', name: 'S', source: 'SOMETHING_NEW' });
  assert.equal(model.source?.name, 'SOMETHING_NEW');
});

test('an alert popup shows the event, severity as an Official reading, and when it ends', () => {
  const model = weatherAlertPopupModel({
    event: 'Winter Storm Warning',
    severity: 'Severe',
    headline: 'Winter Storm Warning issued December 9 at 3:12PM EST until December 11 at 7:00AM EST by NWS Burlington VT',
    areaDesc: 'Northern Green Mountains; Southern Green Mountains',
    effective: '2026-12-10T05:00:00-05:00',
    expires: '2026-12-11T07:00:00-05:00',
    lat: 44.5,
    lng: -72.8,
  });
  assert.equal(model.kindLabel, 'Weather alert');
  assert.equal(model.title, 'Winter Storm Warning');
  assert.equal(model.subtitle, 'Northern Green Mountains; Southern Green Mountains');
  assert.deepEqual(model.reading, { value: 'Severe', label: 'Severity', tag: 'Official' });
  assert.equal(model.details?.[1], 'Thu 5:00 AM to Fri 7:00 AM');
  assert.equal(model.source?.name, 'National Weather Service');
  assert.equal(model.links[0].href, '/?tab=alerts');
});

test('an alert with no severity or times has no reading and no invented lines', () => {
  const model = weatherAlertPopupModel({
    event: 'Special Weather Statement', severity: 'Unknown', headline: 'Special Weather Statement', areaDesc: null,
    effective: null, expires: null, lat: 44, lng: -73,
  });
  assert.equal(model.reading, undefined);
  assert.deepEqual(model.details, []);
});

test('alertTimeLabel returns null for missing or unreadable times', () => {
  assert.equal(alertTimeLabel(null), null);
  assert.equal(alertTimeLabel('not a date'), null);
});
