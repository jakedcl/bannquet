import { unstable_cache } from 'next/cache';
import { formatEt } from '@/lib/mountain-weather/format-display';
import { officialMapCatalog } from '@/lib/mountain-weather/official-maps/catalog';
import { discoverNohrscSfav2Maps } from '@/lib/mountain-weather/official-maps/discover-nohrsc-sfav2';
import { headImageMeta, pickNewestImageUrl } from '@/lib/mountain-weather/official-maps/head-image';
import type {
  OfficialMapCatalogEntry,
  OfficialMapGroupId,
  OfficialMapsBundle,
  ResolvedOfficialMap,
} from '@/lib/mountain-weather/official-maps/types';
import {
  OFFICIAL_MAP_KIND_LABELS,
  OLD_GRAPHIC_DAYS,
} from '@/lib/mountain-weather/official-maps/types';

const POOL = 6;

async function mapPool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await fn(items[index]);
    }
  }
  const workers = Math.min(limit, items.length);
  if (workers === 0) return results;
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return results;
}

function emptyGroups(): Record<OfficialMapGroupId, ResolvedOfficialMap[]> {
  return {
    'snow-winter': [],
    forecast: [],
    'satellite-radar': [],
    'rivers-ice': [],
    outlooks: [],
    'space-weather': [],
  };
}

async function resolveOne(entry: OfficialMapCatalogEntry): Promise<ResolvedOfficialMap | null> {
  let imageUrl = entry.imageUrl;
  let lastModified: string | null = null;
  let httpOk = false;

  if (entry.imageUrlCandidates && entry.imageUrlCandidates.length > 1) {
    const picked = await pickNewestImageUrl(entry.imageUrlCandidates);
    imageUrl = picked.url;
    lastModified = picked.lastModified;
    httpOk = picked.ok;
  } else {
    const meta = await headImageMeta(imageUrl);
    httpOk = meta.ok;
    lastModified = meta.lastModified;
  }

  if (!httpOk) return null;

  const ageDays =
    lastModified != null ? (Date.now() - Date.parse(lastModified)) / (24 * 3_600_000) : null;
  const veryOld = ageDays != null && ageDays > OLD_GRAPHIC_DAYS;
  const stale = ageDays != null && ageDays > 2;

  return {
    id: entry.id,
    label: entry.label,
    group: entry.group,
    operator: entry.operator,
    kind: entry.kind,
    kindLabel: OFFICIAL_MAP_KIND_LABELS[entry.kind],
    pageUrl: entry.pageUrl,
    imageUrl,
    lastModified,
    lastModifiedEt: lastModified ? formatEt(lastModified) : null,
    stale,
    veryOld,
    httpOk,
    offices: entry.offices ?? [],
  };
}

export type OfficialMapsQuery = {
  mapsHub?: boolean;
  snowHub?: boolean;
  snowTab?: boolean;
  office?: string | null;
};

function matchesQuery(entry: OfficialMapCatalogEntry, q: OfficialMapsQuery): boolean {
  if (q.mapsHub && !entry.mapsHub) return false;
  if (q.snowHub && !entry.snowHub) return false;
  if (q.snowTab && !entry.snowTab) return false;
  if (q.office && entry.offices?.length && !entry.offices.includes(q.office)) return false;
  return true;
}

async function loadOfficialMapsUncached(query: OfficialMapsQuery): Promise<OfficialMapsBundle> {
  const nohrsc = await discoverNohrscSfav2Maps();
  const catalog = [...officialMapCatalog(), ...nohrsc].filter((e) => matchesQuery(e, query));
  const failedIds: string[] = [];
  const resolved = await mapPool(catalog, POOL, async (entry) => {
    const row = await resolveOne(entry);
    if (!row) failedIds.push(entry.id);
    return row;
  });
  const byGroup = emptyGroups();
  for (const row of resolved) {
    if (!row) continue;
    byGroup[row.group].push(row);
  }
  for (const group of Object.keys(byGroup) as OfficialMapGroupId[]) {
    byGroup[group].sort((a, b) => a.label.localeCompare(b.label));
  }
  return { byGroup, failedIds, resolvedAt: new Date().toISOString() };
}

function cacheKey(query: OfficialMapsQuery): string[] {
  return [
    'official-maps-v1',
    query.mapsHub ? 'hub' : '',
    query.snowHub ? 'snow-hub' : '',
    query.snowTab ? 'snow-tab' : '',
    query.office ?? 'all',
  ].filter(Boolean);
}

export function readOfficialMaps(query: OfficialMapsQuery): Promise<OfficialMapsBundle> {
  return unstable_cache(() => loadOfficialMapsUncached(query), cacheKey(query), {
    revalidate: 300,
  })();
}