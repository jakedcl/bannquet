import type { ExpressionSpecification } from 'maplibre-gl';

/**
 * Route stroke widths by zoom (exponential base 1.5). Casing stays a little wider
 * than the colored line at each stop so the outline still reads when zoomed in.
 */
const ROUTE_LINE: ExpressionSpecification = [
  'interpolate',
  ['exponential', 1.5],
  ['zoom'],
  5, 1,
  9, 1.25,
  11, 2.5,
  12, 2.75,
  14, 3.25,
  16, 3.75,
];

const ROUTE_LINE_SELECTED: ExpressionSpecification = [
  'interpolate',
  ['exponential', 1.5],
  ['zoom'],
  5, 1.5,
  9, 1.75,
  11, 3.75,
  12, 4,
  14, 4.75,
  16, 5.5,
];

const ROUTE_CASING: ExpressionSpecification = [
  'interpolate',
  ['exponential', 1.5],
  ['zoom'],
  5, 1.25,
  9, 1.75,
  11, 5,
  12, 5.5,
  14, 6.5,
  16, 7.5,
];

const ROUTE_CASING_SELECTED: ExpressionSpecification = [
  'interpolate',
  ['exponential', 1.5],
  ['zoom'],
  5, 2,
  9, 2.5,
  11, 7,
  12, 7.5,
  14, 9,
  16, 10,
];

/** Invisible hit target: stays easy to tap when the visible line is thin. */
const ROUTE_HIT: ExpressionSpecification = [
  'interpolate',
  ['exponential', 1.5],
  ['zoom'],
  5, 14,
  9, 16,
  11, 18,
  12, 19,
  14, 20,
  16, 22,
];

export function exploreRouteLineWidth(): ExpressionSpecification {
  return ['case', ['boolean', ['feature-state', 'selected'], false], ROUTE_LINE_SELECTED, ROUTE_LINE];
}

export function exploreRouteCasingWidth(): ExpressionSpecification {
  return ['case', ['boolean', ['feature-state', 'selected'], false], ROUTE_CASING_SELECTED, ROUTE_CASING];
}

export function exploreRouteHitWidth(): ExpressionSpecification {
  return ROUTE_HIT;
}

export function groupMapRouteLineWidth(): ExpressionSpecification {
  return ROUTE_LINE;
}