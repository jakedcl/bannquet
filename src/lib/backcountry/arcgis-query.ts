/** Zoom bucket for cache keys and consistent simplification tiers. */
export function backcountryZoomBucket(zoom: number): number {
  const z = Math.round(zoom);
  if (z >= 14) return 14;
  if (z >= 12) return 12;
  if (z >= 10) return 10;
  if (z >= 8) return 8;
  return 6;
}

/** ~½ Web Mercator screen pixel in degrees at `zoom` and latitude (for maxAllowableOffset). */
export function halfPixelDegrees(zoom: number, lat: number): number {
  if (zoom >= 14) return 0;
  const clamped = Math.max(0, Math.min(22, zoom));
  const worldPx = 256 * 2 ** clamped;
  const latRad = (lat * Math.PI) / 180;
  const cosLat = Math.max(0.2, Math.cos(latRad));
  const degreesPerPx = 360 / (worldPx * cosLat);
  return degreesPerPx * 0.5;
}

export function geometryPrecisionForZoom(zoom: number): number {
  const bucket = backcountryZoomBucket(zoom);
  if (bucket >= 14) return 7;
  if (bucket <= 8) return 5;
  return 6;
}

export function bboxCenterLat(bbox: [number, number, number, number]): number {
  return (bbox[1] + bbox[3]) / 2;
}