import type { ExpressionSpecification } from 'maplibre-gl';
import { mapColorForActivity } from '@/lib/activities';

/** Default hike/route red used for pin dots when no activity color is set. */
export const PIN_DOT_FILL = mapColorForActivity('hike');

const PIN_DOT_RADIUS: ExpressionSpecification = [
  'interpolate',
  ['exponential', 1.5],
  ['zoom'],
  5, 3,
  10, 4,
  14, 5,
  16, 6,
];

const PIN_DOT_STROKE: ExpressionSpecification = [
  'interpolate',
  ['linear'],
  ['zoom'],
  5, 1,
  14, 1.5,
  16, 1.5,
];

/** Invisible target for taps; stays generous on a phone. */
const PIN_DOT_HIT: ExpressionSpecification = [
  'interpolate',
  ['exponential', 1.5],
  ['zoom'],
  5, 16,
  10, 18,
  14, 20,
  16, 22,
];

export function mapPinDotRadius(): ExpressionSpecification {
  return PIN_DOT_RADIUS;
}

export function mapPinDotRadiusActive(): ExpressionSpecification {
  return ['case', ['boolean', ['feature-state', 'active'], false], ['*', PIN_DOT_RADIUS, 1.45], PIN_DOT_RADIUS];
}

export function mapPinDotStrokeWidth(): ExpressionSpecification {
  return PIN_DOT_STROKE;
}

export function mapPinDotHitRadius(): ExpressionSpecification {
  return PIN_DOT_HIT;
}

/** Pin color on the map: route red unless the feature carries an activity color. */
export function mapPinDotFill(): ExpressionSpecification {
  return ['coalesce', ['get', 'color'], PIN_DOT_FILL];
}