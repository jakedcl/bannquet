type Bbox = [number, number, number, number];

function ringBbox(coords: number[][]): Bbox {
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const [lon, lat] of coords) {
    if (lon < west) west = lon;
    if (lon > east) east = lon;
    if (lat < south) south = lat;
    if (lat > north) north = lat;
  }
  return [west, south, east, north];
}

function geometryBbox(geometry: GeoJSON.Geometry): Bbox | null {
  switch (geometry.type) {
    case 'Point':
      return [geometry.coordinates[0], geometry.coordinates[1], geometry.coordinates[0], geometry.coordinates[1]];
    case 'MultiPoint':
    case 'LineString':
      return ringBbox(geometry.coordinates as number[][]);
    case 'MultiLineString':
    case 'Polygon':
      return ringBbox((geometry.coordinates as number[][][]).flat());
    case 'MultiPolygon':
      return ringBbox((geometry.coordinates as number[][][][]).flat(2));
    case 'GeometryCollection':
      return geometryBboxUnion(geometry.geometries);
    default:
      return null;
  }
}

function geometryBboxUnion(geometries: GeoJSON.Geometry[]): Bbox | null {
  let merged: Bbox | null = null;
  for (const geometry of geometries) {
    const box = geometryBbox(geometry);
    if (!box) continue;
    if (!merged) merged = box;
    else {
      merged = [
        Math.min(merged[0], box[0]),
        Math.min(merged[1], box[1]),
        Math.max(merged[2], box[2]),
        Math.max(merged[3], box[3]),
      ];
    }
  }
  return merged;
}

export function bboxesIntersect(a: Bbox, b: Bbox): boolean {
  const [aw, as, ae, an] = a;
  const [bw, bs, be, bn] = b;
  return aw < be && ae > bw && as < bn && an > bs;
}

/** Features whose geometry bounds touch the query bbox (used when reusing a cached source layer). */
export function featuresInBbox(features: GeoJSON.Feature[], bbox: Bbox): GeoJSON.Feature[] {
  return features.filter((feature) => {
    if (!feature.geometry) return false;
    const bounds = geometryBbox(feature.geometry);
    return bounds != null && bboxesIntersect(bounds, bbox);
  });
}