import { queryCatalog } from '@/lib/catalog/query';
import { normalizeSearchText } from '@/lib/site-search';
import { bannquetUrl } from '@/lib/mcp/links';
import { isSearchKind, loadSlimCatalog, MCP_SEARCH_KINDS, type SlimCatalogRow } from '@/lib/mcp/catalog-slim';
import { envelope, okResult, runTool, sourceOf, type McpToolResult } from '@/lib/mcp/result';
import type { SearchPlacesInput } from '@/lib/mcp/schemas';
import { rememberTtl } from '@/lib/ttl-memo';
import type { CatalogItem } from '@/lib/catalog/types';

function asCatalogItem(row: SlimCatalogRow): CatalogItem {
  return {
    id: row.id,
    slug: row.slug,
    kind: row.kind,
    name: row.name,
    region: null,
    state: row.state,
    lat: row.lat,
    lng: row.lng,
    elevationFt: row.elevationFt,
    tags: [],
    href: row.href,
    mapHref: null,
    sourceId: row.sourceId,
    where: null,
    meta: {},
    searchText: row.searchText,
  };
}

function rank(rows: SlimCatalogRow[], query: string): SlimCatalogRow[] {
  const needle = normalizeSearchText(query);
  return [...rows].sort((a, b) => score(b, needle) - score(a, needle) || a.name.localeCompare(b.name));
}

function score(row: SlimCatalogRow, needle: string): number {
  const name = normalizeSearchText(row.name);
  if (name === needle) return 100;
  if (name.startsWith(needle)) return 80;
  if (name.includes(needle)) return 60;
  if (row.searchText.includes(needle)) return 40;
  return 0;
}

export async function searchPlaces(input: SearchPlacesInput): Promise<McpToolResult> {
  return runTool(async () => {
    const kinds = (input.kinds ?? [...MCP_SEARCH_KINDS]).filter(isSearchKind);
    const limit = input.limit ?? 5;
    const state = input.state?.toLowerCase();
    const cacheKey = `mcp:search:${input.query}:${kinds.join(',')}:${state ?? ''}:${limit}`;
    return rememberTtl(cacheKey, 5 * 60 * 1000, async () => {
      const slim = (await loadSlimCatalog()).filter((row) => isSearchKind(row.kind));
      const matched = queryCatalog(slim.map(asCatalogItem), {
        q: input.query,
        kinds,
        state,
      });
      const ranked = rank(
        matched.map((item) => slim.find((row) => row.id === item.id)!).filter(Boolean),
        input.query,
      ).slice(0, limit);

      const results = ranked.map((row) => ({
        id: row.id,
        kind: row.kind,
        name: row.name,
        state: row.state,
        elevationFt: row.elevationFt,
        lat: row.lat,
        lng: row.lng,
        bannquetUrl: bannquetUrl(row.href),
      }));

      const notes = results.length === 0 ? ['No Bannquet place matched.'] : [];
      const structured = envelope({
        path: results[0] ? new URL(results[0].bannquetUrl).pathname : '/',
        sources: [sourceOf('Bannquet catalog', new Date().toISOString(), 'ok')],
        notes,
        data: { results },
      });
      const summary =
        results.length === 0
          ? 'No Bannquet place matched. Try a mountain, gauge, fishing spot, or webcam name.'
          : `${results.length} Bannquet match${results.length === 1 ? '' : 'es'} for “${input.query}”: ${results
              .map((row) => row.name)
              .join(', ')}. ${structured.bannquetUrl}`;
      return okResult(summary, structured);
    });
  });
}
