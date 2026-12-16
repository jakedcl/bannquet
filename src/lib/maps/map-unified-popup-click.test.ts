import assert from 'node:assert/strict';
import test from 'node:test';
import { buildUnifiedMapPopupModel } from '@/lib/maps/map-unified-popup-build';
import type { MapPopupHit } from '@/lib/maps/map-popup-types';

function weatherHit(layerId: string, name: string): MapPopupHit {
  return {
    layerId,
    feature: {
      properties: { type: 'weather-avalanche', name, href: '/avy', source: 'NYSAC' },
      geometry: { type: 'Polygon', coordinates: [] },
    },
  };
}

test('buildUnifiedMapPopupModel builds weather shaded areas and points', () => {
  const at = { lng: -73.9, lat: 44.1 };
  const zone = buildUnifiedMapPopupModel(weatherHit('wm-avalanche-fill', 'Adirondack Park'), at);
  assert.ok(zone?.title.includes('Adirondack'));
  const point = buildUnifiedMapPopupModel(
    {
      layerId: 'wm-point-hit',
      feature: {
        properties: { type: 'weather-place', name: 'Mt Marcy', href: '/w', source: 'NWS' },
        geometry: { type: 'Point', coordinates: [at.lng, at.lat] },
      },
    },
    at,
  );
  assert.equal(point?.title, 'Mt Marcy');
});

test('buildUnifiedMapPopupModel skips community hit layers', () => {
  const model = buildUnifiedMapPopupModel(
    {
      layerId: 'explore-pin-hit',
      feature: { properties: { id: '1' } },
    },
    { lng: 0, lat: 0 },
  );
  assert.equal(model, null);
});