import { parseBackcountryBbox } from './parse-bbox';

/** Loose WGS84 envelopes (west, south, east, north) for state-scoped backcountry APIs. */
export const STATE_VIEW_BOUNDS = {
  NY: [-79.9, 40.4, -71.75, 45.2] as const,
  NH: [-72.65, 42.68, -70.55, 45.35] as const,
  VT: [-73.55, 42.72, -71.45, 45.05] as const,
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