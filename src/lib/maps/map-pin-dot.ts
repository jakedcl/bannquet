import type { ExpressionSpecification } from 'maplibre-gl';
import { mapColorForActivity } from '@/lib/activities';
import {
  MAP_PIN_DOT_SIZE_AT_FULL_ZOOM,
  MAP_PIN_HALO_COLOR,
  mapPinCirclePaint,
  mapPinCircleRadius,
  mapPinHitCirclePaint,
  mapPinHitRadius,
  mapPinStrokeWidth,
} from '@/lib/maps/map-pin-style';

/** Default hike/route red used for pin dots when no activity color is set. */
export const PIN_DOT_FILL = mapColorForActivity('hike');

export function mapPinDotRadius(): ExpressionSpecification {
  return mapPinCircleRadius(MAP_PIN_DOT_SIZE_AT_FULL_ZOOM);
}

export function mapPinDotStrokeWidth(): ExpressionSpecification {
  return mapPinStrokeWidth();
}

export function mapPinDotHitRadius(): ExpressionSpecification {
  return mapPinHitRadius(MAP_PIN_DOT_SIZE_AT_FULL_ZOOM);
}

/** Pin color on the map: route red unless the feature carries an activity color. */
export function mapPinDotFill(): ExpressionSpecification {
  return ['coalesce', ['get', 'color'], PIN_DOT_FILL];
}

/** GPU pin dot paint (`active` is ignored for radius; selection uses popups / DOM marker styling). */
export function mapPinDotCirclePaint(_active?: boolean): ReturnType<typeof mapPinCirclePaint> {
  return mapPinCirclePaint({
    color: mapPinDotFill(),
    strokeColor: MAP_PIN_HALO_COLOR,
  });
}

export function mapPinDotHitPaint(): ReturnType<typeof mapPinHitCirclePaint> {
  return mapPinHitCirclePaint(MAP_PIN_DOT_SIZE_AT_FULL_ZOOM);
}