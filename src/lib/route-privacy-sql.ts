import { sql, type SQL } from 'drizzle-orm';
import { HIDDEN_END_METERS, MAX_HIDDEN_SHARE } from '@/lib/route-privacy';

/**
 * SQL for a `tracks t` row: `cut` is the line without its ends (null when the
 * route shows everything), and `shown` is what this viewer may receive.
 * Use as: `from tracks t cross join lateral (${routeCutSql()}) cut` and
 * select `${shownLineSql(viewerId)}`.
 */
export function routeCutSql(): SQL {
  const share = sql`least(${HIDDEN_END_METERS}::float8 / greatest(ST_Length(t.line), 1), ${MAX_HIDDEN_SHARE}::float8)`;
  return sql`select case when t.hide_ends then ST_LineSubstring(t.line, ${share}, 1 - ${share})::geometry end as line`;
}

export function shownLineSql(viewerId: string | null): SQL {
  return sql`(case when cut.line is not null and t.user_id is distinct from ${viewerId ?? ''}::text then cut.line else t.line::geometry end)`;
}

/** ~5.5 m; enough for the public map, and cheap to cut after. */
export const MAP_LINE_SIMPLIFY_DEG = 0.00005;

/**
 * For the full / near map only. `tolerance` is in degrees. Plain ST_Simplify on purpose: ST_SimplifyPreserveTopology
 * can't collapse out-and-back routes and returned ~6x more bytes on the same lines. Join as `cross join lateral (${routeSimpleSql()}) simple`
 * before `routeCutFromSimpleSql`, then use `shownSimplifiedLineSql`.
 * Cuts the already-simplified geometry and uses stored distance_m for the
 * hidden-end fraction, so Postgres never runs geodetic ST_Length / ST_LineSubstring
 * on the raw GPS line (that took ~22s for 287 tracks and blew the 7s query cap).
 */
export function routeSimpleSql(tolerance: SQL | number = MAP_LINE_SIMPLIFY_DEG): SQL {
  return sql`select ST_Simplify(t.line::geometry, ${tolerance}) as line`;
}

export function routeCutFromSimpleSql(): SQL {
  const share = sql`least(${HIDDEN_END_METERS}::float8 / greatest(t.distance_m, 1), ${MAX_HIDDEN_SHARE}::float8)`;
  return sql`select case when t.hide_ends then ST_LineSubstring(simple.line, ${share}, 1 - ${share}) end as line`;
}

export function shownSimplifiedLineSql(viewerId: string | null): SQL {
  return sql`(case when cut.line is not null and t.user_id is distinct from ${viewerId ?? ''}::text then cut.line else simple.line end)`;
}

/**
 * Where the route's marker goes. A route with hidden ends puts it mid-line,
 * so the marker doesn't sit on the cut and look like a trailhead.
 */
export function markerPointSql(): SQL {
  return sql`(case when cut.line is not null then ST_LineInterpolatePoint(shown.line, 0.5) else ST_StartPoint(shown.line) end)`;
}
