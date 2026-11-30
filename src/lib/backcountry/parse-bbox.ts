/** `west,south,east,north` in WGS84 for ArcGIS envelope queries. */
export function parseBackcountryBbox(raw: string | null): [number, number, number, number] | null {
  if (!raw?.trim()) return null;
  const parts = raw.split(',').map((part) => Number(part.trim()));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return null;
  const [west, south, east, north] = parts;
  if (west >= east || south >= north) return null;
  if (Math.abs(east - west) > 8 || Math.abs(north - south) > 8) return null;
  return [west, south, east, north];
}

export function bboxKey(bbox: [number, number, number, number]): string {
  return bbox.map((n) => n.toFixed(4)).join(',');
}