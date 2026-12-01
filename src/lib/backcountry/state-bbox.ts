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

type Box = readonly [number, number, number, number];

/**
 * New York is not a rectangle: a single box also covers Pennsylvania, New Jersey, Connecticut and
 * western Massachusetts. These boxes follow the state's real shape, kept just inside the borders
 * (the Pennsylvania line at 42.0 N, the Delaware River, the Hudson, the Connecticut and
 * Massachusetts lines). States without an entry use their STATE_VIEW_BOUNDS box.
 */
const STATE_VIEW_BOXES: Partial<Record<StateCode, readonly Box[]>> = {
  NY: [
    [-79.85, 42.0, -73.35, 45.05], // upstate, north of the Pennsylvania line
    [-75.3, 41.65, -74.55, 42.0], // Sullivan and Orange counties along the Delaware
    [-74.75, 41.45, -73.5, 42.0], // Port Jervis, the lower Catskills and the Hudson Valley
    [-74.95, 41.56, -74.75, 42.0], // Delaware River above Port Jervis
    [-73.85, 41.05, -73.5, 41.4], // Westchester and Putnam
    [-74.3, 40.48, -73.7, 40.95], // New York City
    [-73.75, 40.55, -71.85, 41.3], // Long Island
  ],
  // The single box stops at 41.93 N, which cut off Cape Cod, the islands and the south coast.
  MA: [
    [-73.53, 42.0, -71.8, 42.88], // Berkshires, Pioneer Valley, Worcester
    [-71.4, 41.5, -69.92, 42.88], // Boston, the South Shore, Buzzards Bay
    [-70.95, 41.2, -69.92, 41.8], // Cape Cod, Martha's Vineyard, Nantucket
  ],
  // Pennsylvania's east edge is the Delaware River, and its north edge is 42.0 N except the Erie
  // strip. One box spilled into New York, New Jersey and Ohio.
  PA: [
    [-80.5, 39.72, -75.3, 41.99], // most of the state, west of the upper Delaware
    [-80.5, 41.99, -79.77, 42.25], // Erie
    [-75.3, 40.95, -74.85, 41.85], // Poconos and Pike County, west of the river
    [-75.3, 39.85, -75.0, 40.95], // Lehigh Valley, Bucks and Philadelphia
    [-75.0, 40.05, -74.75, 40.35], // lower Bucks County along the river
  ],
  // Inset from New York: Hudson estuary, Staten Island, and Long Island do not pull NJ data.
  NJ: [
    [-75.58, 40.15, -74.35, 41.36], // inland and north Jersey
    [-75.0, 40.05, -74.55, 40.48], // lower Delaware River shore
    [-74.35, 40.48, -74.08, 41.12], // northeast edge west of the Hudson
    [-74.35, 39.85, -73.95, 40.48], // Atlantic coast south of Raritan Bay
  ],
  // Inset from New York (Long Island Sound) and from Massachusetts and Rhode Island.
  CT: [
    [-73.73, 41.35, -71.78, 42.05], // most of Connecticut
    [-73.55, 40.98, -72.95, 41.35], // southwest corner along Long Island Sound
  ],
  // Inset from Massachusetts and Connecticut (does not need multi-box; state is small).
  RI: [[-71.9, 41.14, -71.11, 42.02]],
  // Inset from New Hampshire so the White Mountains viewport does not fetch Maine GIS.
  ME: [
    [-71.08, 42.97, -70.1, 43.25], // far south — York and Kittery
    [-70.75, 43.5, -66.9, 44.3], // southern and mid-coast (Portland / Casco Bay)
    [-70.75, 44.3, -66.9, 47.46], // Down East and northern coast
    [-71.08, 44.45, -69.5, 47.46], // western lakes and mountains (Rangeley, Moosehead)
  ],
};

function intersects(
  a: [number, number, number, number],
  b: readonly [number, number, number, number],
): boolean {
  const [aw, as, ae, an] = a;
  const [bw, bs, be, bn] = b;
  return aw < be && ae > bw && as < bn && an > bs;
}

export function bboxTouchesState(bbox: [number, number, number, number], state: StateCode): boolean {
  const boxes = STATE_VIEW_BOXES[state];
  if (boxes) return boxes.some((box) => intersects(bbox, box));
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