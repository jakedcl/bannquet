import type { ExpressionSpecification, SymbolLayerSpecification } from 'maplibre-gl';
import { MAP_PIN_HALO_COLOR, mapPinSortKey } from '@/lib/maps/map-pin-style';

/**
 * One screen size for every map pin icon at every zoom (ems relative to the 64px SDF).
 * Tuned to stay readable when zoomed out — not shrunk like the old circle radii.
 */
export const MAP_PIN_ICON_SIZE = 0.5;

const PIN_ACTIVE_SCALE = 1.45;

export function mapPinIconSize(active?: { key: string; scale?: number }): ExpressionSpecification {
  const scale = active?.scale ?? PIN_ACTIVE_SCALE;
  if (!active) return MAP_PIN_ICON_SIZE as unknown as ExpressionSpecification;
  return [
    'case',
    ['boolean', ['feature-state', active.key], false],
    MAP_PIN_ICON_SIZE * scale,
    MAP_PIN_ICON_SIZE,
  ] as ExpressionSpecification;
}

export function mapPinSymbolLayout(
  iconImage: string | ExpressionSpecification,
  sortKeyProperty = 'sortKey',
  active?: { key: string; scale?: number },
): SymbolLayerSpecification['layout'] {
  return {
    'icon-image': iconImage,
    'icon-size': mapPinIconSize(active),
    // Always draw every point (same as legacy circle pins — no collision culling or clusters).
    'icon-allow-overlap': true,
    'icon-ignore-placement': true,
    'icon-anchor': 'center',
    'symbol-sort-key': mapPinSortKey(sortKeyProperty),
  };
}

export type MapPinSymbolPaintOptions = {
  color: string | ExpressionSpecification;
  haloColor?: string | ExpressionSpecification;
  haloWidth?: number | ExpressionSpecification;
  opacity?: number;
};

const DEFAULT_HALO_WIDTH = 1.35;

/** Colored line icons (legend strokes): layer color on the glyph, thin light halo on terrain and imagery. */
export function mapPinSymbolPaint(options: MapPinSymbolPaintOptions): SymbolLayerSpecification['paint'] {
  return {
    'icon-color': options.color,
    'icon-halo-color': options.haloColor ?? MAP_PIN_HALO_COLOR,
    'icon-halo-width': options.haloWidth ?? DEFAULT_HALO_WIDTH,
    'icon-opacity': options.opacity ?? 1,
  };
}

/** Ring-style fishing pins: white glyph with a colored halo ring. */
export function mapPinSymbolRingPaint(
  ringColor: string | ExpressionSpecification,
): SymbolLayerSpecification['paint'] {
  return mapPinSymbolPaint({
    color: '#ffffff',
    haloColor: ringColor,
    haloWidth: 2,
  });
}