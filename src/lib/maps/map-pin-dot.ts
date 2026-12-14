import type { ExpressionSpecification } from 'maplibre-gl';
import { mapColorForActivity } from '@/lib/activities';
import {
  MAP_PIN_HALO_COLOR,
  mapPinCirclePaint,
  mapPinCircleRadius,
  mapPinHitCirclePaint,
  mapPinHitRadius,
  mapPinStrokeWidth,
} from '@/lib/maps/map-pin-style';

/** Default hike/route red used for pin dots when no activity color is set. */
export const PIN_DOT_FILL = mapColorForActivity('hike');

const PIN_DOT_ACTIVE_SCALE = 1.45;

const COMMUNITY_FULL_RADIUS = 5;

export function mapPinDotRadius(): ExpressionSpecification {
  return mapPinCircleRadius(COMMUNITY_FULL_RADIUS);
}

export function mapPinDotRadiusActive(): ExpressionSpecification {
  return mapPinCircleRadius(COMMUNITY_FULL_RADIUS, { key: 'active', scale: PIN_DOT_ACTIVE_SCALE });
}

export function mapPinDotStrokeWidth(): ExpressionSpecification {
  return mapPinStrokeWidth();
}

export function mapPinDotHitRadius(): ExpressionSpecification {
  return mapPinHitRadius(COMMUNITY_FULL_RADIUS);
}

/** Pin color on the map: route red unless the feature carries an activity color. */
export function mapPinDotFill(): ExpressionSpecification {
  return ['coalesce', ['get', 'color'], PIN_DOT_FILL];
}

export function mapPinDotCirclePaint(active: boolean): ReturnType<typeof mapPinCirclePaint> {
  return mapPinCirclePaint({
    color: mapPinDotFill(),
    sizeAtFullZoom: COMMUNITY_FULL_RADIUS,
    strokeColor: MAP_PIN_HALO_COLOR,
    active: active ? { key: 'active', scale: PIN_DOT_ACTIVE_SCALE } : undefined,
  });
}

export function mapPinDotHitPaint(): ReturnType<typeof mapPinHitCirclePaint> {
  return mapPinHitCirclePaint(COMMUNITY_FULL_RADIUS);
}