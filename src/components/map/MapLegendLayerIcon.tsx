import { Icon, type GlyphName } from '@/components/icons/Icon';
import { GLYPHS } from '@/components/icons/glyphs';
import { MAP_LEGEND_NEW_GLYPHS } from '@/components/icons/map-legend-new-glyphs';
import { mapLegendGlyphForRow, type MapLegendGlyphName } from '@/lib/maps/map-legend-icon';

function isNewGlyph(name: MapLegendGlyphName): name is keyof typeof MAP_LEGEND_NEW_GLYPHS {
  return name in MAP_LEGEND_NEW_GLYPHS;
}

/** Layer line icon between the color swatch and label on map legend rows. */
export function MapLegendLayerIcon({ rowId, className = 'h-4 w-4 shrink-0 text-ink' }: { rowId: string; className?: string }) {
  const glyph = mapLegendGlyphForRow(rowId);
  if (!glyph) return null;

  if (isNewGlyph(glyph)) {
    return (
      <svg
        viewBox="0 0 24 24"
        className={className}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        focusable="false"
      >
        {MAP_LEGEND_NEW_GLYPHS[glyph]}
      </svg>
    );
  }

  if (glyph in GLYPHS) {
    return <Icon name={glyph as GlyphName} className={className} strokeWidth={1.75} />;
  }

  return null;
}