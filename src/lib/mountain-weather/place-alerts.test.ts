import assert from 'node:assert/strict';
import test from 'node:test';
import { alertChipAt } from './place-alerts';

function zone(event: string, severity: string, box: [number, number, number, number]): GeoJSON.Feature {
  const [w, s, e, n] = box;
  return {
    type: 'Feature',
    properties: { event, severity },
    geometry: { type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] },
  };
}

test('no alert covers a point outside every zone', () => {
  assert.equal(alertChipAt([zone('Wind Advisory', 'Minor', [0, 0, 1, 1])], 5, 5), null);
});

test('the most severe alert shows, with a count of the others', () => {
  const features = [
    zone('Wind Advisory', 'Minor', [-75, 43, -73, 45]),
    zone('High Wind Warning', 'Severe', [-75, 43, -73, 45]),
    zone('Frost Advisory', 'Minor', [10, 10, 11, 11]),
  ];
  assert.deepEqual(alertChipAt(features, 44, -74), { event: 'High Wind Warning', more: 1 });
});
