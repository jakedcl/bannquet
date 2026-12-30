import { loadCatalogItems } from '@/lib/catalog/load';
import type { CatalogItem, CatalogKind } from '@/lib/catalog/types';
import { rememberTtl } from '@/lib/ttl-memo';

export const MCP_SEARCH_KINDS = [
  'mountain',
  'peak',
  'river_gauge',
  'freshwater_spot',
  'saltwater_spot',
  'webcam',
] as const;

export type McpSearchKind = (typeof MCP_SEARCH_KINDS)[number];

export const MCP_NEARBY_KINDS = [...MCP_SEARCH_KINDS, 'tide_station'] as const;
export type McpNearbyKind = (typeof MCP_NEARBY_KINDS)[number];

export type SlimCatalogRow = {
  id: string;
  slug: string | null;
  kind: CatalogKind;
  name: string;
  state: string | null;
  elevationFt: number | null;
  lat: number | null;
  lng: number | null;
  href: string;
  sourceId: string | null;
  searchText: string;
};

const SLIM_TTL_MS = 5 * 60 * 1000;

function slimRow(item: CatalogItem): SlimCatalogRow {
  return {
    id: item.id,
    slug: item.slug,
    kind: item.kind,
    name: item.name,
    state: item.state,
    elevationFt: item.elevationFt,
    lat: item.lat,
    lng: item.lng,
    href: item.href,
    sourceId: item.sourceId,
    searchText: item.searchText,
  };
}

/** Cached slim catalog rows for MCP search and nearby. Does not keep meta.wire. */
export async function loadSlimCatalog(): Promise<SlimCatalogRow[]> {
  return rememberTtl('mcp:catalog-slim', SLIM_TTL_MS, async () => {
    const items = await loadCatalogItems();
    return items.map(slimRow);
  });
}

export function isSearchKind(kind: string): kind is McpSearchKind {
  return (MCP_SEARCH_KINDS as readonly string[]).includes(kind);
}

export function isNearbyKind(kind: string): kind is McpNearbyKind {
  return (MCP_NEARBY_KINDS as readonly string[]).includes(kind);
}
