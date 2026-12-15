import type { CircleLayerSpecification, ExpressionSpecification } from 'maplibre-gl';

/** Pin dot radius at zoom 9+; every map canvas pin uses this size (zoom curve scales all dots together). */
export const MAP_PIN_DOT_SIZE_AT_FULL_ZOOM = 4.5;

/** Light halo so pins stay visible on Satellite and Hybrid. */
export const MAP_PIN_HALO_COLOR = '#fffefb';

/** Dark outline for Topo. */
export const MAP_PIN_OUTLINE_COLOR = '#1a1714';

type RadiusStop = readonly [zoom: number, number];

/** Shared radius curve: small when zoomed out, full size by z9, slightly larger when very close in. */
const RADIUS_AT_FULL_ZOOM = 9;

const BASE_STOPS: readonly RadiusStop[] = [
  [4, 0.45],
  [RADIUS_AT_FULL_ZOOM, 1],
  [13, 1.2],
  [16, 1.35],
];

function radiusCurve(
  full: number | ExpressionSpecification,
  active?: { key: string; scale: number },
): ExpressionSpecification {
  const expr: unknown[] = ['interpolate', ['linear'], ['zoom']];
  for (const [zoom, factor] of BASE_STOPS) {
    const sized: ExpressionSpecification =
      typeof full === 'number'
        ? (full * factor as unknown as ExpressionSpecification)
        : (['*', factor, full] as ExpressionSpecification);
    if (active) {
      expr.push(
        zoom,
        [
          'case',
          ['boolean', ['feature-state', active.key], false],
          typeof full === 'number' ? full * factor * active.scale : (['*', active.scale, sized] as ExpressionSpecification),
          sized,
        ],
      );
    } else {
      expr.push(zoom, sized);
    }
  }
  return expr as ExpressionSpecification;
}

const HIT_STOPS: readonly RadiusStop[] = [
  [4, 14],
  [10, 18],
  [14, 20],
  [16, 22],
];

const STROKE_STOPS: readonly RadiusStop[] = [
  [4, 1],
  [10, 1.25],
  [14, 1.5],
  [16, 1.5],
];

function zoomLinear(stops: readonly RadiusStop[]): ExpressionSpecification {
  const expr: unknown[] = ['interpolate', ['linear'], ['zoom']];
  for (const [zoom, value] of stops) expr.push(zoom, value);
  return expr as ExpressionSpecification;
}

function zoomRadiusStops(stops: readonly RadiusStop[], active?: { key: string; scale: number }): ExpressionSpecification {
  const expr: unknown[] = ['interpolate', ['exponential', 1.5], ['zoom']];
  for (const [zoom, radius] of stops) {
    if (active) {
      expr.push(zoom, [
        'case',
        ['boolean', ['feature-state', active.key], false],
        radius * active.scale,
        radius,
      ]);
    } else {
      expr.push(zoom, radius);
    }
  }
  return expr as ExpressionSpecification;
}

/** Radius at z9+ defaults to 4.5 unless `sizeAtFullZoom` is set (number or expression). */
export function mapPinCircleRadius(
  sizeAtFullZoom: number | ExpressionSpecification = MAP_PIN_DOT_SIZE_AT_FULL_ZOOM,
  active?: { key: string; scale: number },
): ExpressionSpecification {
  return radiusCurve(sizeAtFullZoom, active);
}

export function mapPinHitRadius(sizeAtFullZoom = MAP_PIN_DOT_SIZE_AT_FULL_ZOOM): ExpressionSpecification {
  const scale = sizeAtFullZoom / MAP_PIN_DOT_SIZE_AT_FULL_ZOOM;
  if (scale === 1) return zoomRadiusStops(HIT_STOPS);
  const expr: unknown[] = ['interpolate', ['exponential', 1.5], ['zoom']];
  for (const [zoom, radius] of HIT_STOPS) expr.push(zoom, radius * scale);
  return expr as ExpressionSpecification;
}

export function mapPinStrokeWidth(): ExpressionSpecification {
  return zoomLinear(STROKE_STOPS);
}

/** Higher values draw on top. */
export function mapPinSortKey(property = 'sortKey', fallback = 0): ExpressionSpecification {
  return ['coalesce', ['get', property], fallback];
}

export function mapPinCircleLayout(sortKeyProperty = 'sortKey'): CircleLayerSpecification['layout'] {
  return {
    'circle-sort-key': mapPinSortKey(sortKeyProperty),
  };
}

export type MapPinCirclePaintOptions = {
  color: string | ExpressionSpecification;
  sizeAtFullZoom?: number | ExpressionSpecification;
  strokeColor?: string | ExpressionSpecification;
  strokeWidth?: ExpressionSpecification;
  opacity?: number;
  active?: { key: string; scale: number };
};

/** Standard GPU pin dot: always drawn (circles do not collide away). */
export function mapPinCirclePaint(options: MapPinCirclePaintOptions): CircleLayerSpecification['paint'] {
  const {
    color,
    sizeAtFullZoom = MAP_PIN_DOT_SIZE_AT_FULL_ZOOM,
    strokeColor = MAP_PIN_HALO_COLOR,
    strokeWidth = mapPinStrokeWidth(),
    opacity = 1,
    active,
  } = options;
  return {
    'circle-color': color,
    'circle-radius': mapPinCircleRadius(sizeAtFullZoom, active),
    'circle-stroke-width': strokeWidth,
    'circle-stroke-color': strokeColor,
    'circle-opacity': opacity,
  };
}

export function mapPinHitCirclePaint(sizeAtFullZoom = MAP_PIN_DOT_SIZE_AT_FULL_ZOOM): CircleLayerSpecification['paint'] {
  return {
    'circle-radius': mapPinHitRadius(sizeAtFullZoom),
    'circle-opacity': 0,
    'circle-color': '#000000',
  };
}

/** Applies the shared zoom curve to a radius expression (legacy; prefer a single `MAP_PIN_DOT_SIZE_AT_FULL_ZOOM`). */
export function mapPinRadiusFromKindMatch(
  radiusMatchExpression: ExpressionSpecification,
  active?: { key: string; scale: number },
): ExpressionSpecification {
  return mapPinCircleRadius(radiusMatchExpression, active);
}