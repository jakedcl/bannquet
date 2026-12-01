import { parseBackcountryBbox } from './parse-bbox';

/**
 * Tight-ish WGS84 envelopes (west, south, east, north) for state-scoped backcountry APIs.
 * Edges sit just inside borders so border bboxes don't spuriously hit neighbors.
 */
export const STATE_VIEW_BOUNDS = {
  NY: [-79.85, 40.48, -71.88, 45.05] as const,
  NH: [-72.62, 42.7, -70.58, 45.33] as const,
  VT: [-73.44, 42.73, -71.48, 45.02] as const,
  MA: [-73.55, 41.93, -69.92, 42.88] as const,
  CT: [-73.73, 40.98, -71.78, 42.05] as const,
  RI: [-71.9, 41.14, -71.11, 42.02] as const,
  ME: [-71.08, 42.97, -66.9, 47.46] as const,
  NJ: [-75.58, 38.85, -73.88, 41.36] as const,
  PA: [-80.55, 39.72, -74.69, 42.52] as const,
} as const;

export type StateCode = keyof typeof STATE_VIEW_BOUNDS;

function intersects(
  a: [number, number, number, number],
  b: readonly [number, number, number, number],
): boolean {
  const [aw, as, ae, an] = a;
  const [bw, bs, be, bn] = b;
  return aw < be && ae > bw && as < bn && an > bs;
}

export function bboxTouchesState(bbox: [number, number, number, number], state: StateCode): boolean {
  return intersects(bbox, STATE_VIEW_BOUNDS[state]);
}

export function statesForBboxString(bbox: string | null): StateCode[] {
  const parsed = parseBackcountryBbox(bbox);
  if (!parsed) return [];
  return (Object.keys(STATE_VIEW_BOUNDS) as StateCode[]).filter((code) => bboxTouchesState(parsed, code));
}

export function statesForBbox(bbox: [number, number, number, number]): StateCode[] {
  return (Object.keys(STATE_VIEW_BOUNDS) as StateCode[]).filter((code) => bboxTouchesState(bbox, code));
}