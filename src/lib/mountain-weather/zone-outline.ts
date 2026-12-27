type Outline = GeoJSON.Polygon | GeoJSON.MultiPolygon;
type Ring = GeoJSON.Position[];

/** About 200 m: under one pixel at the zooms alert areas are drawn. */
const TOLERANCE_DEG = 0.002;
/** East-west degrees are shorter than north-south ones at Northeast latitudes. */
const LNG_SCALE = 0.72;

/** Douglas-Peucker on a closed ring, split at the point farthest from its start. */
function simplifyRing(ring: Ring): Ring {
  if (ring.length < 5) return ring;
  const last = ring.length - 1;
  const x = ring.map((p) => p[0] * LNG_SCALE);
  const y = ring.map((p) => p[1]);
  let split = 0;
  let splitDistance = -1;
  for (let i = 1; i < last; i += 1) {
    const d = (x[i] - x[0]) ** 2 + (y[i] - y[0]) ** 2;
    if (d > splitDistance) {
      splitDistance = d;
      split = i;
    }
  }
  const keep = new Set([0, split, last]);
  const stack: Array<[number, number]> = [
    [0, split],
    [split, last],
  ];
  while (stack.length > 0) {
    const [a, b] = stack.pop()!;
    const dx = x[b] - x[a];
    const dy = y[b] - y[a];
    const length2 = dx * dx + dy * dy;
    let farthest = -1;
    let far = TOLERANCE_DEG ** 2;
    for (let i = a + 1; i < b; i += 1) {
      const t = length2 ? Math.max(0, Math.min(1, ((x[i] - x[a]) * dx + (y[i] - y[a]) * dy) / length2)) : 0;
      const d = (x[i] - x[a] - t * dx) ** 2 + (y[i] - y[a] - t * dy) ** 2;
      if (d > far) {
        far = d;
        farthest = i;
      }
    }
    if (farthest > 0) {
      keep.add(farthest);
      stack.push([a, farthest], [farthest, b]);
    }
  }
  return [...keep].sort((a, b) => a - b).map((i) => ring[i].map((v) => Math.round(v * 1e4) / 1e4));
}

/**
 * A lighter copy of an NWS zone outline for drawing. The published outlines trace every inlet, and
 * a stormy day's alerts came to 13 MB. Islets and holes too small to draw are dropped; a zone
 * always keeps at least its longest outline.
 */
export function simplifyZoneOutline<T extends Outline | null>(outline: T): T {
  if (!outline) return outline;
  const polygons = outline.type === 'Polygon' ? [outline.coordinates] : outline.coordinates;
  const drawn = polygons.map((rings) => rings.map(simplifyRing).filter((ring, i) => i === 0 || ring.length >= 4));
  let kept = drawn.filter((rings) => rings[0]?.length >= 4);
  if (kept.length === 0) {
    kept = [polygons.reduce((a, b) => ((b[0]?.length ?? 0) > (a[0]?.length ?? 0) ? b : a))];
  }
  return (
    outline.type === 'Polygon' ? { type: 'Polygon', coordinates: kept[0] } : { type: 'MultiPolygon', coordinates: kept }
  ) as T;
}
