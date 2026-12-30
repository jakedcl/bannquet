import { loadSlimCatalog } from '@/lib/mcp/catalog-slim';
import { resolveMountainPageCatalog, type MountainPageCatalog } from '@/lib/mountains/mountain-page-catalog';
import { canonicalPlaceId } from '@/lib/mountain-weather/slugs';
import { normalizeSearchText } from '@/lib/site-search';

/**
 * A mountain from whatever a client passes: a page id ("mount-marcy"), a search_places id, or a plain name
 * ("Mount Marcy"). Models often send the name before they have searched, and a name used to come back as no match.
 */
export async function resolveMountainInput(raw: string): Promise<MountainPageCatalog | null> {
  const trimmed = raw.replace(/^(mountain|peak):/i, '').trim();
  const direct = await resolveMountainPageCatalog(canonicalPlaceId(trimmed));
  if (direct) return direct;

  const needle = normalizeSearchText(trimmed);
  if (!needle) return null;
  const slug = needle.replace(/ /g, '-');
  if (slug !== trimmed) {
    const bySlug = await resolveMountainPageCatalog(canonicalPlaceId(slug));
    if (bySlug) return bySlug;
  }

  const rows = (await loadSlimCatalog()).filter((row) => row.kind === 'mountain' || row.kind === 'peak');
  const name = (row: (typeof rows)[number]) => normalizeSearchText(row.name);
  const hits = [
    ...rows.filter((row) => name(row) === needle),
    ...rows.filter((row) => name(row).startsWith(needle)),
    ...rows.filter((row) => name(row).includes(needle)),
  ];
  for (const row of hits.slice(0, 3)) {
    for (const id of [row.slug, row.href.split('/').pop(), row.id.replace(/^(mountain|peak):/i, '')]) {
      if (!id) continue;
      const found = await resolveMountainPageCatalog(canonicalPlaceId(id));
      if (found) return found;
    }
  }
  return null;
}
