import assert from 'node:assert/strict';
import test from 'node:test';
import {
  popupAnchorLngLat,
  shouldShowGridForecastChip,
  stackPopupForecastAt,
  withPopupAt,
} from './popup-grid-forecast-chip';

test('forecast point pins skip the corner chip', () => {
  const model = {
    title: 'Mount Marcy',
    kindLabel: 'Forecast point',
    reading: { value: '24°', label: 'High', tag: 'Forecast' as const },
    links: [],
    at: { lat: 44.1, lng: -73.9 },
  };
  assert.equal(shouldShowGridForecastChip(model), false);
});

test('stations show the chip when coordinates are present', () => {
  const model = {
    title: 'Summit',
    kindLabel: 'Summit station',
    reading: { value: '14°', label: 'Temperature', tag: 'Measured' as const },
    links: [],
    at: { lat: 44.1, lng: -73.9 },
  };
  assert.equal(shouldShowGridForecastChip(model), true);
});

test('popupAnchorLngLat prefers the picked feature coordinates', () => {
  const fallback = { lat: 44, lng: -73 };
  assert.deepEqual(
    popupAnchorLngLat({ title: 'Trailhead', kindLabel: 'Trailhead', links: [], at: { lat: 42.5, lng: -72.1 } }, fallback),
    { lat: 42.5, lng: -72.1 },
  );
  assert.deepEqual(
    popupAnchorLngLat({ title: 'Area', kindLabel: 'Zone', links: [] }, fallback),
    fallback,
  );
});

test('stack chip uses the first model with coordinates', () => {
  const at = stackPopupForecastAt([
    { title: 'A', kindLabel: 'Trail', links: [] },
    { title: 'B', kindLabel: 'Gauge', links: [], at: { lat: 1, lng: 2 } },
  ]);
  assert.deepEqual(at, { lat: 1, lng: 2 });
  assert.deepEqual(withPopupAt({ title: 'X', kindLabel: 'Y', links: [] }, { lat: 3, lng: 4 }).at, { lat: 3, lng: 4 });
});