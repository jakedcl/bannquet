/** A point on a replayable route path. */
export type ReplayPoint = {
  /** Seconds from the start of the replay. */
  t: number;
  lng: number;
  lat: number;
  height: number;
  /** Meters travelled so far. */
  dist: number;
};

export type RouteActivity = 'bike' | 'hike' | 'run' | 'walk' | 'snow' | 'other';

export type ReplayTrack = {
  kind: 'route';
  points: ReplayPoint[];
  durationSeconds: number;
  lengthMeters: number;
  start: { lng: number; lat: number };
  sourceT0: number;
  activity?: RouteActivity;
};

export type ReplaySample = {
  lng: number;
  lat: number;
  height: number;
  /** Direction of travel, degrees clockwise from north. */
  course: number;
  /** 0 to 1 through the replay (by time). */
  fraction: number;
  /** 0 to 1 along the path (by distance travelled). */
  distanceFraction: number;
  t: number;
};

const EARTH_RADIUS_M = 6_371_000;
const toRad = (deg: number) => (deg * Math.PI) / 180;

export function distanceMeters(aLng: number, aLat: number, bLng: number, bLat: number): number {
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Initial bearing from a to b, degrees clockwise from north, 0 to 360. */
export function bearingDegrees(aLng: number, aLat: number, bLng: number, bLat: number): number {
  const phi1 = toRad(aLat);
  const phi2 = toRad(bLat);
  const dLng = toRad(bLng - aLng);
  const y = Math.sin(dLng) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLng);
  return (((Math.atan2(y, x) * 180) / Math.PI) % 360 + 360) % 360;
}

/** How fast a route is replayed at 1x. */
export const ROUTE_SPEED_MPS: Record<string, number> = { bike: 7, hike: 1.5, run: 1.5, walk: 1.4, snow: 8, other: 3.5 };

/** On-foot routes (hikes, runs and walks) share the fast replay steps and the 100x start. */
export function isFootRouteActivity(activity: RouteActivity | null | undefined): boolean {
  return activity === 'hike' || activity === 'run' || activity === 'walk';
}

/** The replay of a route: constant speed along its length. */
export function routeReplayTrack(coords: [number, number][], activity = 'other'): ReplayTrack | null {
  if (coords.length < 2) return null;
  const speed = ROUTE_SPEED_MPS[activity] ?? ROUTE_SPEED_MPS.other!;
  const points: ReplayPoint[] = [];
  let dist = 0;
  for (const [lng, lat] of coords) {
    const prev = points[points.length - 1];
    if (prev) {
      const step = distanceMeters(prev.lng, prev.lat, lng, lat);
      if (step === 0) continue;
      dist += step;
    }
    points.push({ t: dist / speed, lng, lat, height: 0, dist });
  }
  const last = points[points.length - 1];
  if (points.length < 2 || !last || last.t <= 0) return null;
  const routeActivity: RouteActivity =
    activity === 'bike' || activity === 'hike' || activity === 'run' || activity === 'walk' || activity === 'snow' || activity === 'other'
      ? activity
      : 'other';
  return {
    kind: 'route',
    points,
    durationSeconds: last.t,
    lengthMeters: dist,
    start: { lng: points[0]!.lng, lat: points[0]!.lat },
    sourceT0: 0,
    activity: routeActivity,
  };
}

function indexAt(points: ReplayPoint[], t: number): number {
  let lo = 0;
  let hi = points.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (points[mid]!.t <= t) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

function positionAt(track: ReplayTrack, t: number) {
  const { points } = track;
  const clamped = Math.min(track.durationSeconds, Math.max(0, t));
  const i = indexAt(points, clamped);
  const a = points[i]!;
  const b = points[i + 1];
  if (!b) return { lng: a.lng, lat: a.lat, height: a.height, dist: a.dist };
  const k = (clamped - a.t) / (b.t - a.t);
  return {
    lng: a.lng + (b.lng - a.lng) * k,
    lat: a.lat + (b.lat - a.lat) * k,
    height: a.height + (b.height - a.height) * k,
    dist: a.dist + (b.dist - a.dist) * k,
  };
}

export function courseAt(track: ReplayTrack, t: number, windowSeconds = 4): number {
  for (const window of [windowSeconds, windowSeconds * 4, windowSeconds * 16]) {
    const a = positionAt(track, t - window / 2);
    const b = positionAt(track, t + window / 2);
    if (distanceMeters(a.lng, a.lat, b.lng, b.lat) > 1) return bearingDegrees(a.lng, a.lat, b.lng, b.lat);
  }
  return 0;
}

export function sampleReplay(track: ReplayTrack, t: number): ReplaySample {
  const clamped = Math.min(track.durationSeconds, Math.max(0, t));
  const { dist, ...position } = positionAt(track, clamped);
  return {
    ...position,
    course: courseAt(track, clamped),
    fraction: track.durationSeconds > 0 ? clamped / track.durationSeconds : 0,
    distanceFraction: track.lengthMeters > 0 ? Math.min(1, dist / track.lengthMeters) : 0,
    t: clamped,
  };
}

export function timeAtDistance(track: ReplayTrack, meters: number): number {
  const { points } = track;
  const target = Math.min(track.lengthMeters, Math.max(0, meters));
  let lo = 0;
  let hi = points.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (points[mid]!.dist <= target) lo = mid;
    else hi = mid - 1;
  }
  const a = points[lo]!;
  const b = points[lo + 1];
  if (!b || b.dist === a.dist) return a.t;
  return a.t + ((target - a.dist) / (b.dist - a.dist)) * (b.t - a.t);
}

export type ReplaySpeed = 1 | 32 | 64 | 100 | 500;
export const REPLAY_SPEEDS: ReplaySpeed[] = [1, 32, 64];
export const HIKE_REPLAY_SPEEDS: ReplaySpeed[] = [1, 100, 500];

export function replaySpeedsFor(activity?: RouteActivity | null): ReplaySpeed[] {
  if (isFootRouteActivity(activity)) return HIKE_REPLAY_SPEEDS;
  return REPLAY_SPEEDS;
}

const TARGET_WATCH_SECONDS = 90;

export function defaultReplaySpeed(durationSeconds: number, activity?: RouteActivity | null): ReplaySpeed {
  if (isFootRouteActivity(activity)) return 100;
  for (const speed of REPLAY_SPEEDS) {
    if (durationSeconds / speed <= TARGET_WATCH_SECONDS) return speed;
  }
  return 32;
}

export function isReplaySpeedAllowed(speed: ReplaySpeed, activity?: RouteActivity | null): boolean {
  return replaySpeedsFor(activity).includes(speed);
}