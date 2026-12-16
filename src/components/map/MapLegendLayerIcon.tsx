import { useId, type ReactNode } from 'react';
import type { GlyphName } from '@/components/icons/Icon';
import { GLYPHS } from '@/components/icons/glyphs';
import { MAP_LEGEND_NEW_GLYPHS } from '@/components/icons/map-legend-new-glyphs';
import { mapLegendIconPaint } from '@/lib/maps/map-legend-icon-colors';
import type { MapLegendSwatch } from '@/lib/maps/map-legend';
import { mapLegendGlyphForRow, type MapLegendGlyphName } from '@/lib/maps/map-legend-icon';

function glyphPaths(glyph: MapLegendGlyphName): ReactNode | null {
  if (glyph in MAP_LEGEND_NEW_GLYPHS) {
    return MAP_LEGEND_NEW_GLYPHS[glyph as keyof typeof MAP_LEGEND_NEW_GLYPHS];
  }
  if (glyph in GLYPHS) {
    return GLYPHS[glyph as GlyphName];
  }
  return null;
}

/** Layer line icon on map legend rows; colored from the same swatch sources as map pins. */
export function MapLegendLayerIcon({
  rowId,
  swatch,
  memberIds,
  className = 'h-4 w-4 shrink-0',
}: {
  rowId: string;
  swatch?: MapLegendSwatch;
  memberIds?: readonly string[];
  className?: string;
}) {
  const gradientId = useId();
  const glyph = mapLegendGlyphForRow(rowId);
  const paths = glyph ? glyphPaths(glyph) : null;
  if (!glyph || !paths) return null;

  const { colors, dashed, gradient } = mapLegendIconPaint(swatch, memberIds);
  const useSoftGradient = gradient && colors.length > 1;
  const useBandGradient = !useSoftGradient && colors.length > 1;
  const singleColor = colors.length === 1 ? colors[0] : undefined;

  const strokePaint =
    useSoftGradient || useBandGradient ? `url(#${gradientId})` : (singleColor ?? 'currentColor');

  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} ${strokePaint === 'currentColor' ? 'text-ink' : ''}`}
      fill="none"
      stroke={strokePaint}
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={dashed ? '3 2' : undefined}
      aria-hidden
      focusable="false"
    >
      {useSoftGradient ? (
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
            {colors.map((color, index) => (
              <stop
                key={`${color}-${index}`}
                offset={`${(index / Math.max(colors.length - 1, 1)) * 100}%`}
                stopColor={color}
              />
            ))}
          </linearGradient>
        </defs>
      ) : null}
      {useBandGradient ? (
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
            {colors.flatMap((color, index) => {
              const start = (index / colors.length) * 100;
              const end = ((index + 1) / colors.length) * 100;
              return [
                <stop key={`${color}-a-${index}`} offset={`${start}%`} stopColor={color} />,
                <stop key={`${color}-b-${index}`} offset={`${end}%`} stopColor={color} />,
              ];
            })}
          </linearGradient>
        </defs>
      ) : null}
      <g style={singleColor ? { color: singleColor } : undefined}>{paths}</g>
    </svg>
  );
}