import { MAP_PIN_DOT_SIZE_AT_FULL_ZOOM, MAP_PIN_HALO_COLOR, MAP_PIN_OUTLINE_COLOR } from '@/lib/maps/map-pin-style';

/** Fixed pixel radius for preview SVG dots (~z12, matches GPU pin proportions). */
export const PREVIEW_PIN_RADIUS = MAP_PIN_DOT_SIZE_AT_FULL_ZOOM;
export const PREVIEW_PIN_RADIUS_FOCUS = PREVIEW_PIN_RADIUS * 1.25;
export const PREVIEW_PIN_STROKE = 1.25;
export const PREVIEW_PIN_HALO = MAP_PIN_HALO_COLOR;
export const PREVIEW_LINE_WIDTH = 2.5;
export const PREVIEW_ROUTE_CASING = MAP_PIN_OUTLINE_COLOR;