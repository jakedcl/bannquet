import type { ExpressionSpecification, SymbolLayerSpecification } from 'maplibre-gl';
import { MAP_PIN_HALO_COLOR, mapPinSortKey } from '@/lib/maps/map-pin-style';

/**
 * One screen size for every map pin icon at every zoom (ems relative to the 64px SDF).
 * Tuned to stay readable when zoomed out — not shrunk like the old circle radii.
 */
export const MAP_PIN_ICON_SIZE = 0.44;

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

/** Colored SDF pin icons (layer color on `icon-color`, light halo for Satellite / Hybrid). */
export function mapPinSymbolPaint(options: MapPinSymbolPaintOptions): SymbolLayerSpecification['paint'] {
  return {
    'icon-color': options.color,
    'icon-halo-color': options.haloColor ?? MAP_PIN_HALO_COLOR,
    'icon-halo-width': options.haloWidth ?? 1.75,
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
    haloWidth: 2.5,
  });
}