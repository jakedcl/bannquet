import assert from 'node:assert/strict';
import test from 'node:test';
import { weatherPopupModel } from './weather-popup';

test('a station popup names its kind, keeps the detail and source, and links its own page first', () => {
  const model = weatherPopupModel({
    type: 'weather-station', name: 'Whiteface Summit', href: '/weather/stations/wf', detail: 'Mountainside',
    source: 'NYS Mesonet', lat: 44.3659, lng: -73.9031,
  });
  assert.equal(model.kindLabel, 'Weather station');
  assert.deepEqual(model.details, ['Mountainside']);
  assert.equal(model.source?.name, 'NYS Mesonet');
  assert.equal(model.links[0].href, '/weather/stations/wf');
});

test('no page link when the point has none, and the name is not repeated as a detail', () => {
  const model = weatherPopupModel({ type: 'weather-aqi', name: 'Air', href: '#', detail: null, source: null, lat: 40, lng: -100 });
  assert.equal(model.links.length, 0);
  assert.deepEqual(model.details, []);
});
