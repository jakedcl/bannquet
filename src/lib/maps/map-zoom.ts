/**
 * Zoom levels at which map detail turns on, shared by every map so they feel the same.
 * `points` is where pins and access sites appear, `fills` where areas draw, `lines` where trails,
 * regulation lines and other linework draw. A map's own layers import these instead of writing numbers.
 */
export const MAP_ZOOM = {
  publicLand: 6,
  points: 5,
  fills: 9,
  lines: 10,
} as const;

/** The status text for a map that has detail still hidden at this zoom, or null once all of it shows. */
export function zoomNoticeText(
  zoom: number,
  copy: { pointsHint: string; linesHint: (level: number) => string },
): string | null {
  if (zoom >= MAP_ZOOM.lines) return null;
  return zoom < MAP_ZOOM.points ? copy.pointsHint : copy.linesHint(MAP_ZOOM.lines);
}

/** Marker radius that starts small when zoomed out (so many pins fit) and reaches full size by zoom 9. */
export function pointRadiusByZoom(full: unknown): unknown[] {
  return ['interpolate', ['linear'], ['zoom'], MAP_ZOOM.points, ['*', 0.45, full], 9, full];
}
