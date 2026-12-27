import assert from 'node:assert/strict';
import test from 'node:test';
import { simplifyZoneOutline } from '@/lib/mountain-weather/zone-outline';

const circle = (cx: number, cy: number, r: number, n: number): GeoJSON.Position[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((i % n) / n) * Math.PI * 2;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });

test('a detailed outline gets lighter, stays closed and keeps its extent', () => {
  const { coordinates } = simplifyZoneOutline<GeoJSON.Polygon>({ type: 'Polygon', coordinates: [circle(-74, 44, 0.5, 4000)] });
  const ring = coordinates[0];
  assert.ok(ring.length > 12 && ring.length < 100, String(ring.length));
  assert.deepEqual(ring[0], ring[ring.length - 1]);
  const lats = ring.map((p) => p[1]);
  assert.ok(Math.abs(Math.max(...lats) - 44.5) < 0.004);
  assert.ok(Math.abs(Math.min(...lats) - 43.5) < 0.004);
});

test('islets too small to draw go, but a zone never disappears', () => {
  const islet = circle(-70, 43, 0.0005, 20);
  const both = simplifyZoneOutline<GeoJSON.MultiPolygon>({ type: 'MultiPolygon', coordinates: [[circle(-74, 44, 0.5, 400)], [islet]] });
  assert.equal(both.coordinates.length, 1);
  const alone = simplifyZoneOutline<GeoJSON.MultiPolygon>({ type: 'MultiPolygon', coordinates: [[islet]] });
  assert.deepEqual(alone.coordinates, [[islet]]);
  assert.equal(simplifyZoneOutline(null), null);
});
