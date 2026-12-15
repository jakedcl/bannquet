/**
 * Bounding regions for the offline backcountry tile build (Northeast hiking coverage).
 * Kept separate from live viewport fetches so the weekly job does not change API behavior.
 */

/** West, south, east, north — NY through ME plus edges of NJ/PA/CT/RI for national layers. */
export const BACKCOUNTRY_TILE_BUILD_EXTENT: readonly [number, number, number, number] = [
  -79.85,
  40.48,
  -66.9,
  47.46,
];

export function bboxStringFromTuple(box: readonly [number, number, number, number]): string {
  const [w, s, e, n] = box;
  return `${w},${s},${e},${n}`;
}

/** Grid cells for ArcGIS queries so each viewport stays under record caps. */
export function tileBuildGridBboxes(stepDegrees = 1): string[] {
  const [west, south, east, north] = BACKCOUNTRY_TILE_BUILD_EXTENT;
  const out: string[] = [];
  for (let lat = south; lat < north; lat += stepDegrees) {
    const n = Math.min(north, lat + stepDegrees);
    for (let lng = west; lng < east; lng += stepDegrees) {
      const e = Math.min(east, lng + stepDegrees);
      out.push(`${lng},${lat},${e},${n}`);
    }
  }
  return out;
}