import { normalizeSearchText } from '@/lib/site-search';
import type { CatalogItem, CatalogQuery, CatalogSort } from '@/lib/catalog/types';

function compareSort(a: CatalogItem, b: CatalogItem, sort: CatalogSort): number {
  switch (sort) {
    case 'elevation':
      return (b.elevationFt ?? -1) - (a.elevationFt ?? -1);
    case 'state':
      return (a.state ?? '').localeCompare(b.state ?? '') || a.name.localeCompare(b.name);
    case 'name':
    default:
      return a.name.localeCompare(b.name);
  }
}

/** In-memory catalog filter used by `/api/search` scoping and page helpers. */
export function queryCatalog(items: readonly CatalogItem[], params: CatalogQuery = {}): CatalogItem[] {
  let out = [...items];

  if (params.kinds?.length) {
    const kinds = new Set(params.kinds);
    out = out.filter((row) => kinds.has(row.kind));
  }

  if (params.state && params.state !== 'all') {
    const state = params.state.toLowerCase();
    out = out.filter((row) => row.state === state);
  }

  if (params.where && params.where !== 'all') {
    const where = params.where.toLowerCase();
    out = out.filter((row) => row.where === where || row.where === 'both');
  }

  if (params.tag && params.tag !== 'all') {
    out = out.filter((row) => row.tags.includes(params.tag!));
  }

  if (params.list && params.list !== 'all') {
    const list = params.list;
    out = out.filter((row) => row.tags.includes(list));
  }

  const needle = params.q?.trim();
  if (needle) {
    const norm = normalizeSearchText(needle);
    out = out.filter((row) => row.searchText.includes(norm) || normalizeSearchText(row.name).includes(norm));
  }

  const sort = params.sort ?? 'name';
  out.sort((a, b) => compareSort(a, b, sort));

  if (params.limit != null && params.limit > 0) out = out.slice(0, params.limit);
  return out;
}