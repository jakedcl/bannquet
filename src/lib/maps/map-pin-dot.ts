import type { ExpressionSpecification } from 'maplibre-gl';
import { mapColorForActivity } from '@/lib/activities';

/** Default hike/route red used for pin dots when no activity color is set. */
export const PIN_DOT_FILL = mapColorForActivity('hike');

type RadiusStop = readonly [zoom: number, radius: number];

const PIN_DOT_STOPS: readonly RadiusStop[] = [
  [5, 2],
  [10, 3.5],
  [14, 5],
  [16, 6],
];

const PIN_DOT_ACTIVE_FACTOR = 1.45;

const PIN_DOT_STROKE_STOPS: readonly RadiusStop[] = [
  [5, 1],
  [14, 1.5],
  [16, 1.5],
];

const PIN_DOT_HIT_STOPS: readonly RadiusStop[] = [
  [5, 16],
  [10, 18],
  [14, 20],
  [16, 22],
];

function zoomRadius(
  stops: readonly RadiusStop[],
  featureState?: { key: string; scale?: number },
): ExpressionSpecification {
  const base = featureState?.scale ?? 1;
  const expr: unknown[] = ['interpolate', ['exponential', 1.5], ['zoom']];
  for (const [zoom, radius] of stops) {
    if (featureState) {
      const activeRadius = radius * base;
      expr.push(zoom, [
        'case',
        ['boolean', ['feature-state', featureState.key], false],
        activeRadius,
        radius,
      ]);
    } else {
      expr.push(zoom, radius);
    }
  }
  return expr as ExpressionSpecification;
}

function zoomLinear(stops: readonly RadiusStop[]): ExpressionSpecification {
  const expr: unknown[] = ['interpolate', ['linear'], ['zoom']];
  for (const [zoom, value] of stops) expr.push(zoom, value);
  return expr as ExpressionSpecification;
}

export function mapPinDotRadius(): ExpressionSpecification {
  return zoomRadius(PIN_DOT_STOPS);
}

export function mapPinDotRadiusActive(): ExpressionSpecification {
  return zoomRadius(PIN_DOT_STOPS, { key: 'active', scale: PIN_DOT_ACTIVE_FACTOR });
}

export function mapPinDotStrokeWidth(): ExpressionSpecification {
  return zoomLinear(PIN_DOT_STROKE_STOPS);
}

export function mapPinDotHitRadius(): ExpressionSpecification {
  return zoomRadius(PIN_DOT_HIT_STOPS);
}

/** Pin color on the map: route red unless the feature carries an activity color. */
export function mapPinDotFill(): ExpressionSpecification {
  return ['coalesce', ['get', 'color'], PIN_DOT_FILL];
}