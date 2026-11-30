import type { ExpressionSpecification } from 'maplibre-gl';

type WidthStop = readonly [zoom: number, width: number];

const ROUTE_LINE_STOPS: readonly WidthStop[] = [
  [5, 1.5],
  [7, 1.5],
  [9, 2],
  [11, 2.5],
  [12, 2.75],
  [14, 3.25],
  [16, 3.75],
];

const ROUTE_LINE_SELECTED_STOPS: readonly WidthStop[] = [
  [5, 2],
  [7, 2],
  [9, 2.5],
  [11, 3.75],
  [12, 4],
  [14, 4.75],
  [16, 5.5],
];

const ROUTE_CASING_STOPS: readonly WidthStop[] = [
  [5, 2.5],
  [7, 2.5],
  [9, 3],
  [11, 5],
  [12, 5.5],
  [14, 6.5],
  [16, 7.5],
];

const ROUTE_CASING_SELECTED_STOPS: readonly WidthStop[] = [
  [5, 3.25],
  [7, 3.25],
  [9, 3.75],
  [11, 7],
  [12, 7.5],
  [14, 9],
  [16, 10],
];

const ROUTE_HIT_STOPS: readonly WidthStop[] = [
  [5, 14],
  [9, 16],
  [11, 18],
  [12, 19],
  [14, 20],
  [16, 22],
];

/** `interpolate` on zoom must be top-level; feature-state branches sit at each stop. */
function zoomWidth(
  stops: readonly WidthStop[],
  selectedStops?: readonly WidthStop[],
): ExpressionSpecification {
  const expr: unknown[] = ['interpolate', ['exponential', 1.5], ['zoom']];
  for (let i = 0; i < stops.length; i++) {
    const [zoom, width] = stops[i];
    if (selectedStops) {
      const selectedWidth = selectedStops[i][1];
      expr.push(zoom, [
        'case',
        ['boolean', ['feature-state', 'selected'], false],
        selectedWidth,
        width,
      ]);
    } else {
      expr.push(zoom, width);
    }
  }
  return expr as ExpressionSpecification;
}

export function exploreRouteLineWidth(): ExpressionSpecification {
  return zoomWidth(ROUTE_LINE_STOPS, ROUTE_LINE_SELECTED_STOPS);
}

export function exploreRouteCasingWidth(): ExpressionSpecification {
  return zoomWidth(ROUTE_CASING_STOPS, ROUTE_CASING_SELECTED_STOPS);
}

export function exploreRouteHitWidth(): ExpressionSpecification {
  return zoomWidth(ROUTE_HIT_STOPS);
}

export function groupMapRouteLineWidth(): ExpressionSpecification {
  return zoomWidth(ROUTE_LINE_STOPS);
}