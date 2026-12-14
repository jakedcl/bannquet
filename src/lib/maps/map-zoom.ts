/**
 * Maps draw everything that has been loaded at every zoom; nothing is hidden because you are zoomed out.
 * The only zoom limit left is on the server side: trails and regulation lines are queried live from state
 * services for the area on screen, and only from `linesLoadZoom` in (a wider view would be a huge query).
 */
export const MAP_ZOOM = {
  /** Where layers start drawing: all of them, always. */
  render: 0,
  /** Zoom from which trails and regulation lines are fetched from the state services. */
  linesLoadZoom: 10,
} as const;

/** A short status line while trails and lines are not loaded yet at this zoom, or null once they are. */
export function zoomNoticeText(zoom: number, linesHint: (level: number) => string): string | null {
  return zoom < MAP_ZOOM.linesLoadZoom ? linesHint(MAP_ZOOM.linesLoadZoom) : null;
}

/** Marker radius that is small when zoomed far out (so many pins fit) and full size by zoom 9. */
export function pointRadiusByZoom(full: unknown): unknown[] {
  return ['interpolate', ['linear'], ['zoom'], 4, ['*', 0.45, full], 9, full];
}
