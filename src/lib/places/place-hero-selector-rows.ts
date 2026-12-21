import type { HomePlaceSelectorRow } from '@/components/home/HomePlaceSelector';
import { buildHomePlaceSelectorRows } from '@/lib/places-directory';

export function buildPlaceHeroSelectorRows(): HomePlaceSelectorRow[] {
  return buildHomePlaceSelectorRows().map((row) => {
    const mountainSlug =
      row.kind === 'mountain' && row.href.startsWith('/places/')
        ? row.href.slice('/places/'.length)
        : null;
    return {
      id: row.id,
      name: row.name,
      kind: row.kind,
      href: row.href,
      stateName: row.stateName,
      sectionTitle: row.sectionTitle,
      mountainSlug,
    };
  });
}