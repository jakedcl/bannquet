import type { HomePlaceSelectorRow } from '@/components/home/HomePlaceSelector';
import {
  buildHomePlaceSelectorRows,
  loadHomePlaceSelectorRows,
  type UnifiedPlaceRow,
} from '@/lib/places-directory';

export function heroSelectorRowsFromUnified(rows: UnifiedPlaceRow[]): HomePlaceSelectorRow[] {
  return rows.map((row) => {
    const mountainSlug =
      row.kind === 'mountain' && row.href.startsWith('/places/')
        ? row.href.slice('/places/'.length)
        : null;
    return {
      id: row.id,
      name: row.name,
      kind: row.kind,
      href: row.href,
      state: row.state,
      stateName: row.stateName,
      sectionTitle: row.sectionTitle,
      elevationFt: row.elevationFt,
      isBase: row.isBase,
      lat: row.lat,
      lng: row.lng,
      mountainSlug,
    };
  });
}

/** File-built picker rows. Used by tests and as the catalog fallback. */
export function buildPlaceHeroSelectorRows(): HomePlaceSelectorRow[] {
  return heroSelectorRowsFromUnified(buildHomePlaceSelectorRows());
}

/** Runtime picker rows from `catalog_poi`, with the file list as fallback. */
export async function loadPlaceHeroSelectorRows(): Promise<HomePlaceSelectorRow[]> {
  return heroSelectorRowsFromUnified(await loadHomePlaceSelectorRows());
}
